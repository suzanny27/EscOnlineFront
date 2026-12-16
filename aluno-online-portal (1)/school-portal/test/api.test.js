import assert from 'node:assert/strict';
import test from 'node:test';
import api, { authManagementApi, loginApi } from '../src/services/api.js';

test('API client uses VITE_API_URL, prefixes business routes, and adds the bearer token', async () => {
  const originalFetch = globalThis.fetch;
  const originalUrl = process.env.VITE_API_URL;
  const originalStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const storedValues = new Map([['authSession', JSON.stringify({ token: 'test-token' })]]);
  let request;

  process.env.VITE_API_URL = 'https://api.example.test/api/';
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key) => storedValues.get(key) ?? null,
      setItem: (key, value) => storedValues.set(key, value),
      removeItem: (key) => storedValues.delete(key),
    },
  });
  globalThis.fetch = async (url, options) => {
    request = { url, options };
    return new Response('[]', { status: 200 });
  };

  try {
    const response = await api.get('/alunos', { params: { page: 2, size: 25 } });

    assert.equal(request.url, 'https://api.example.test/api/alunos?page=2&size=25');
    assert.equal(request.options.headers.get('Authorization'), 'Bearer test-token');
    assert.deepEqual(response.data, []);
  } finally {
    globalThis.fetch = originalFetch;
    if (originalUrl === undefined) delete process.env.VITE_API_URL;
    else process.env.VITE_API_URL = originalUrl;
    if (originalStorage) Object.defineProperty(globalThis, 'localStorage', originalStorage);
    else delete globalThis.localStorage;
  }
});

test('API client sends cadastro requests to the documented backend when VITE_API_URL is unset', async () => {
  const originalFetch = globalThis.fetch;
  const originalUrl = process.env.VITE_API_URL;
  let request;

  process.env.VITE_API_URL = '';
  globalThis.fetch = async (url, options) => {
    request = { url, options };
    return new Response('{}', { status: 201 });
  };

  try {
    await api.post('/turmas', { anoSerie: '1º Ano', nome: 'Turma A' });

    assert.equal(request.url, 'https://aluno-online-1.onrender.com/api/turmas');
    assert.deepEqual(JSON.parse(request.options.body), { anoSerie: '1º Ano', nome: 'Turma A' });
  } finally {
    globalThis.fetch = originalFetch;
    if (originalUrl === undefined) delete process.env.VITE_API_URL;
    else process.env.VITE_API_URL = originalUrl;
  }
});

test('login client calls the auth route without an API prefix or authorization header', async () => {
  const originalFetch = globalThis.fetch;
  const originalUrl = process.env.VITE_API_URL;
  const originalStorage = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
  let request;

  process.env.VITE_API_URL = 'https://api.example.test';
  Object.defineProperty(globalThis, 'sessionStorage', {
    configurable: true,
    value: { getItem: () => 'existing-token' },
  });
  globalThis.fetch = async (url, options) => {
    request = { url, options };
    return new Response('{}', { status: 200 });
  };

  try {
    await loginApi.post('/auth/login', { email: 'user@example.test', senha: 'secret' });

    assert.equal(request.url, 'https://api.example.test/auth/login');
    assert.equal(request.options.headers.has('Authorization'), false);
    assert.deepEqual(JSON.parse(request.options.body), {
      email: 'user@example.test',
      senha: 'secret',
    });
  } finally {
    globalThis.fetch = originalFetch;
    if (originalUrl === undefined) delete process.env.VITE_API_URL;
    else process.env.VITE_API_URL = originalUrl;
    if (originalStorage) Object.defineProperty(globalThis, 'sessionStorage', originalStorage);
    else delete globalThis.sessionStorage;
  }
});

test('admin account client posts to auth users route with the saved bearer token', async () => {
  const originalFetch = globalThis.fetch;
  const originalUrl = process.env.VITE_API_URL;
  const originalStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const storedValues = new Map([['authSession', JSON.stringify({ token: 'admin-token' })]]);
  let request;

  process.env.VITE_API_URL = 'https://api.example.test/api';
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: (key) => storedValues.get(key) ?? null },
  });
  globalThis.fetch = async (url, options) => {
    request = { url, options };
    return new Response('{}', { status: 201 });
  };

  try {
    await authManagementApi.post('/auth/usuarios', {
      nome: 'Aluno Exemplo',
      email: 'aluno@example.test',
      senha: 'senha-segura-123',
      perfil: 'ALUNO',
      perfilId: 321,
    });

    assert.equal(request.url, 'https://api.example.test/auth/usuarios');
    assert.equal(request.options.headers.get('Authorization'), 'Bearer admin-token');
    assert.deepEqual(JSON.parse(request.options.body), {
      nome: 'Aluno Exemplo',
      email: 'aluno@example.test',
      senha: 'senha-segura-123',
      perfil: 'ALUNO',
      perfilId: 321,
    });
  } finally {
    globalThis.fetch = originalFetch;
    if (originalUrl === undefined) delete process.env.VITE_API_URL;
    else process.env.VITE_API_URL = originalUrl;
    if (originalStorage) Object.defineProperty(globalThis, 'localStorage', originalStorage);
    else delete globalThis.localStorage;
  }
});

test('API client reports a timeout instead of waiting indefinitely', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (_url, options) => new Promise((_resolve, reject) => {
    options.signal.addEventListener('abort', () => {
      const error = new Error('Request aborted');
      error.name = 'AbortError';
      reject(error);
    }, { once: true });
  });

  try {
    await assert.rejects(
      loginApi.post('/auth/login', { email: 'user@example.test', senha: 'secret' }, { timeoutMs: 5 }),
      (error) => {
        assert.match(error.message, /O servidor demorou para responder/);
        assert.equal(error.code, 'ETIMEDOUT');
        return true;
      },
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('API errors include backend status and a readable permission message', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({ message: 'Forbidden' }), {
    status: 403,
    headers: { 'Content-Type': 'application/json' },
  });

  try {
    await assert.rejects(
      api.get('/notas'),
      (error) => {
        assert.equal(error.response.status, 403);
        assert.equal(error.message, 'Sem permissão para acessar este recurso');
        assert.equal(error.response.data.message, 'Sem permissão para acessar este recurso');
        return true;
      },
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('authorized 401 clears the saved session and notifies the app', async () => {
  const originalFetch = globalThis.fetch;
  const originalLocalStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const originalSessionStorage = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const storedValues = new Map([['authSession', JSON.stringify({ token: 'expired-token' })]]);
  const events = [];

  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key) => storedValues.get(key) ?? null,
      removeItem: (key) => storedValues.delete(key),
    },
  });
  Object.defineProperty(globalThis, 'sessionStorage', {
    configurable: true,
    value: { removeItem: () => {} },
  });
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: { dispatchEvent: (event) => events.push(event) },
  });
  globalThis.fetch = async () => new Response('', { status: 401 });

  try {
    await assert.rejects(api.get('/alunos'), (error) => {
      assert.equal(error.response.status, 401);
      return true;
    });

    assert.equal(storedValues.has('authSession'), false);
    assert.equal(events[0].type, 'auth:expired');
  } finally {
    globalThis.fetch = originalFetch;
    if (originalLocalStorage) Object.defineProperty(globalThis, 'localStorage', originalLocalStorage);
    else delete globalThis.localStorage;
    if (originalSessionStorage) Object.defineProperty(globalThis, 'sessionStorage', originalSessionStorage);
    else delete globalThis.sessionStorage;
    if (originalWindow) Object.defineProperty(globalThis, 'window', originalWindow);
    else delete globalThis.window;
  }
});
