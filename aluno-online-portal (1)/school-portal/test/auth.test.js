import assert from 'node:assert/strict';
import test from 'node:test';
import api from '../src/services/api.js';
import { getMatricula, getRoleForProfile, login, logout } from '../src/services/authService.js';

function installStorage(values = new Map()) {
  const originalLocalStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const originalSessionStorage = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');

  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value),
      removeItem: (key) => values.delete(key),
    },
  });
  Object.defineProperty(globalThis, 'sessionStorage', {
    configurable: true,
    value: { removeItem: () => {} },
  });

  return () => {
    if (originalLocalStorage) Object.defineProperty(globalThis, 'localStorage', originalLocalStorage);
    else delete globalThis.localStorage;
    if (originalSessionStorage) Object.defineProperty(globalThis, 'sessionStorage', originalSessionStorage);
    else delete globalThis.sessionStorage;
  };
}

test('login sends credentials, checks selected role, stores the full session, and authenticates API requests', async () => {
  const previousFetch = globalThis.fetch;
  const previousUrl = process.env.VITE_API_URL;
  const storedValues = new Map();
  const restoreStorage = installStorage(storedValues);
  const requests = [];

  process.env.VITE_API_URL = 'https://api.example.test';
  globalThis.fetch = async (url, options) => {
    requests.push({ url, options });
    const data = requests.length === 1
      ? {
        token: 'test-token',
        tipo: 'Bearer',
        id: 1,
        nome: 'Admin',
        email: 'admin@escola.com',
        perfil: 'ADMIN',
        perfilId: 8,
      }
      : [];
    return new Response(JSON.stringify(data), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };

  try {
    const user = await login({ email: 'admin@escola.com', senha: 'senha-segura' });

    assert.equal(requests[0].url, 'https://api.example.test/auth/login');
    assert.deepEqual(JSON.parse(requests[0].options.body), {
      email: 'admin@escola.com',
      senha: 'senha-segura',
    });
    assert.equal(requests[0].options.headers.has('Authorization'), false);
    assert.equal(user.role, 'gestao');
    assert.deepEqual(JSON.parse(storedValues.get('authSession')), user);
    assert.equal(Object.hasOwn(JSON.parse(storedValues.get('authSession')), 'senha'), false);

    await api.get('/alunos');
    assert.equal(requests[1].url, 'https://api.example.test/api/alunos');
    assert.equal(requests[1].options.headers.get('Authorization'), 'Bearer test-token');

    logout();
    assert.equal(storedValues.has('authSession'), false);
  } finally {
    globalThis.fetch = previousFetch;
    if (previousUrl === undefined) delete process.env.VITE_API_URL;
    else process.env.VITE_API_URL = previousUrl;
    restoreStorage();
  }
});

test('responsible login sends its own credentials and stores the returned profile and linked matricula', async () => {
  const previousFetch = globalThis.fetch;
  const previousUrl = process.env.VITE_API_URL;
  const storedValues = new Map();
  const restoreStorage = installStorage(storedValues);
  let request;

  process.env.VITE_API_URL = 'https://api.example.test';
  globalThis.fetch = async (url, options) => {
    request = { url, options };
    return new Response(JSON.stringify({
      token: 'responsible-token',
      tipo: 'Bearer',
      id: 8,
      nome: 'Responsável',
      email: 'responsavel@example.test',
      perfil: 'RESPONSAVEL',
      perfilId: 31,
      alunoMatricula: 12345,
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };

  try {
    const user = await login({
      email: 'aluno@example.test',
      senha: 'senha-secreta',
      comoResponsavel: true,
    });

    assert.equal(request.url, 'https://api.example.test/auth/login');
    assert.deepEqual(JSON.parse(request.options.body), {
      email: 'aluno@example.test',
      senha: 'senha-secreta',
      comoResponsavel: true,
    });
    assert.equal(user.role, 'responsavel');
    assert.equal(user.alunoMatricula, 12345);
    assert.equal(getMatricula(), '12345');
    const savedSession = JSON.parse(storedValues.get('authSession'));
    assert.equal(savedSession.alunoMatricula, 12345);
    assert.equal(Object.hasOwn(savedSession, 'senha'), false);
  } finally {
    globalThis.fetch = previousFetch;
    if (previousUrl === undefined) delete process.env.VITE_API_URL;
    else process.env.VITE_API_URL = previousUrl;
    restoreStorage();
  }
});

test('login maps timeouts, connection failures, and server errors to safe messages', async () => {
  const previousFetch = globalThis.fetch;
  const previousSetTimeout = globalThis.setTimeout;
  const restoreStorage = installStorage(new Map());
  const responses = [
    new Response(JSON.stringify({ message: 'Internal Server Error: private detail' }), { status: 500 }),
    new Response(JSON.stringify({ message: 'Unauthorized' }), { status: 401 }),
  ];
  let loginTimeout;

  globalThis.fetch = async () => {
    const response = responses.shift();
    return response;
  };

  try {
    await assert.rejects(
      login({ email: 'user@example.test', senha: 'secret' }),
      /Ocorreu um problema no servidor/,
    );
    await assert.rejects(
      login({ email: 'user@example.test', senha: 'secret' }),
      /E-mail ou senha inválidos/,
    );

    globalThis.setTimeout = (callback, delay, ...args) => {
      if (delay === 90_000) {
        loginTimeout = delay;
        return previousSetTimeout(callback, 0, ...args);
      }
      return previousSetTimeout(callback, delay, ...args);
    };
    globalThis.fetch = async (_url, { signal }) => new Promise((_resolve, reject) => {
      const rejectAsAborted = () => {
        const error = new Error('Request aborted');
        error.name = 'AbortError';
        reject(error);
      };
      if (signal.aborted) rejectAsAborted();
      else signal.addEventListener('abort', rejectAsAborted, { once: true });
    });
    await assert.rejects(
      login({ email: 'user@example.test', senha: 'secret' }),
      /O servidor demorou para responder/,
    );
    assert.equal(loginTimeout, 90_000);

    globalThis.setTimeout = previousSetTimeout;
    globalThis.fetch = async () => {
      throw new TypeError('Network failure');
    };
    await assert.rejects(
      login({ email: 'user@example.test', senha: 'secret' }),
      (error) => {
        assert.match(error.message, /Não foi possível conectar ao servidor/);
        assert.doesNotMatch(error.message, /Network failure/);
        return true;
      },
    );
  } finally {
    globalThis.fetch = previousFetch;
    globalThis.setTimeout = previousSetTimeout;
    restoreStorage();
  }
});

test('professor login routes using the returned profile and stores the token for API calls', async () => {
  const previousFetch = globalThis.fetch;
  const previousUrl = process.env.VITE_API_URL;
  const storedValues = new Map();
  const restoreStorage = installStorage(storedValues);
  const requests = [];

  process.env.VITE_API_URL = 'https://api.example.test';
  globalThis.fetch = async (url, options) => {
    requests.push({ url, options });
    return new Response(JSON.stringify(requests.length === 1
      ? {
        token: 'professor-token',
        tipo: 'Bearer',
        id: 21,
        nome: 'Professor',
        email: 'professor@example.test',
        perfil: 'PROFESSOR',
        perfilId: 7,
      }
      : []), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };

  try {
    const user = await login({
      email: 'professor@example.test',
      senha: 'senha-segura',
    });
    assert.deepEqual(JSON.parse(requests[0].options.body), {
      email: 'professor@example.test',
      senha: 'senha-segura',
    });
    assert.equal(user.role, 'professor');
    await api.get('/professores/7/turmas');
    assert.equal(requests[1].options.headers.get('Authorization'), 'Bearer professor-token');
  } finally {
    globalThis.fetch = previousFetch;
    if (previousUrl === undefined) delete process.env.VITE_API_URL;
    else process.env.VITE_API_URL = previousUrl;
    restoreStorage();
  }
});

test('login errors never expose the submitted password', async () => {
  const previousFetch = globalThis.fetch;
  const restoreStorage = installStorage(new Map());
  const senha = 'senha-que-nao-pode-aparecer';
  globalThis.fetch = async () => new Response(JSON.stringify({
    message: `Falha ao validar ${senha}`,
  }), {
    status: 500,
    headers: { 'Content-Type': 'application/json' },
  });

  try {
    await assert.rejects(
      login({ email: 'user@example.test', senha, expectedRole: 'aluno' }),
      (error) => {
        assert.equal(error.response.status, 500);
        assert.doesNotMatch(error.message, new RegExp(senha));
        return true;
      },
    );
  } finally {
    globalThis.fetch = previousFetch;
    restoreStorage();
  }
});

test('login uses the backend profile even when it differs from the selected profile', async () => {
  const previousFetch = globalThis.fetch;
  const previousUrl = process.env.VITE_API_URL;
  const storedValues = new Map();
  const restoreStorage = installStorage(storedValues);

  process.env.VITE_API_URL = 'https://api.example.test';
  globalThis.fetch = async () => new Response(JSON.stringify({
    token: 'test-token',
    id: 8,
    nome: 'Estudante',
    perfil: 'ALUNO',
  }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });

  try {
    const user = await login({ email: 'student@example.test', senha: 'senha' });
    assert.equal(user.role, 'aluno');
    assert.equal(JSON.parse(storedValues.get('authSession')).perfil, 'ALUNO');
  } finally {
    globalThis.fetch = previousFetch;
    if (previousUrl === undefined) delete process.env.VITE_API_URL;
    else process.env.VITE_API_URL = previousUrl;
    restoreStorage();
  }
});

test('profile mapping routes all supported roles and rejects unknown roles', () => {
  assert.equal(getRoleForProfile('ALUNO'), 'aluno');
  assert.equal(getRoleForProfile('PROFESSOR'), 'professor');
  assert.equal(getRoleForProfile('RESPONSAVEL'), 'responsavel');
  for (const profile of ['DIRETOR', 'SECRETARIO', 'COORDENADOR', 'ADMIN', 'GESTAO']) {
    assert.equal(getRoleForProfile(profile), 'gestao');
  }
  assert.equal(getRoleForProfile('OUTRO'), null);
});

test('login rejects an unknown profile without creating a session', async () => {
  const previousFetch = globalThis.fetch;
  const previousUrl = process.env.VITE_API_URL;
  const storedValues = new Map();
  const restoreStorage = installStorage(storedValues);

  process.env.VITE_API_URL = 'https://api.example.test';
  globalThis.fetch = async () => new Response(JSON.stringify({
    token: 'test-token',
    perfil: 'OUTRO',
  }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });

  try {
    await assert.rejects(
      login({ email: 'user@example.test', senha: 'senha' }),
      /O perfil retornado pelo servidor não é reconhecido/,
    );
    assert.equal(storedValues.has('authSession'), false);
  } finally {
    globalThis.fetch = previousFetch;
    if (previousUrl === undefined) delete process.env.VITE_API_URL;
    else process.env.VITE_API_URL = previousUrl;
    restoreStorage();
  }
});

test('matrícula uses the student profile id before the test environment fallback', () => {
  const previousMatricula = process.env.VITE_TEST_MATRICULA;
  const storedValues = new Map();
  const restoreStorage = installStorage(storedValues);
  process.env.VITE_TEST_MATRICULA = '9001';

  try {
    assert.equal(getMatricula(), '9001');
    storedValues.set('authSession', JSON.stringify({
      token: 'test-token',
      perfil: 'ALUNO',
      perfilId: 12345,
    }));
    assert.equal(getMatricula(), '12345');
  } finally {
    if (previousMatricula === undefined) delete process.env.VITE_TEST_MATRICULA;
    else process.env.VITE_TEST_MATRICULA = previousMatricula;
    restoreStorage();
  }
});
