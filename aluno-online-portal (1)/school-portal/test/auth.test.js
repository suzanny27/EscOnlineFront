import assert from 'node:assert/strict';
import test from 'node:test';
import api from '../src/services/api.js';
import { login, logout } from '../src/services/authService.js';

test('login sends credentials, stores the token, and authenticates API requests', async () => {
  const previousFetch = globalThis.fetch;
  const previousUrl = process.env.VITE_API_URL;
  const previousStorage = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
  const storedValues = new Map();
  const requests = [];
  Object.defineProperty(globalThis, 'sessionStorage', {
    configurable: true,
    value: {
      getItem: (key) => storedValues.get(key) ?? null,
      setItem: (key, value) => storedValues.set(key, value),
      removeItem: (key) => storedValues.delete(key),
    },
  });

  process.env.VITE_API_URL = 'https://api.example.test';
  globalThis.fetch = async (url, options) => {
    requests.push({ url, options });
    const data = requests.length === 1
      ? { token: 'test-token', tipo: 'Bearer', id: 1, nome: 'Admin', email: 'admin@escola.com', perfil: 'ADMIN' }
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
    assert.equal(storedValues.get('authToken'), 'test-token');
    assert.deepEqual([...storedValues.keys()], ['authToken']);

    await api.get('/alunos');
    assert.equal(requests[1].url, 'https://api.example.test/api/alunos');
    assert.equal(requests[1].options.headers.get('Authorization'), 'Bearer test-token');

    logout();
    assert.equal(storedValues.has('authToken'), false);
  } finally {
    globalThis.fetch = previousFetch;
    if (previousUrl === undefined) delete process.env.VITE_API_URL;
    else process.env.VITE_API_URL = previousUrl;
    if (previousStorage) {
      Object.defineProperty(globalThis, 'sessionStorage', previousStorage);
    } else {
      delete globalThis.sessionStorage;
    }
  }
});
