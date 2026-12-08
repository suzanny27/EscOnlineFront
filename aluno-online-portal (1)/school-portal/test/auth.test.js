import assert from 'node:assert/strict';
import test from 'node:test';
import api, { loginApi } from '../src/services/api.js';
import { login, logout } from '../src/services/authService.js';

test('login sends credentials, stores the token, and authenticates API requests', async () => {
  const previousAdapter = loginApi.defaults.adapter;
  const previousStorage = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
  const storedValues = new Map();
  Object.defineProperty(globalThis, 'sessionStorage', {
    configurable: true,
    value: {
      getItem: (key) => storedValues.get(key) ?? null,
      setItem: (key, value) => storedValues.set(key, value),
      removeItem: (key) => storedValues.delete(key),
    },
  });

  let request;
  loginApi.defaults.adapter = async (config) => {
    request = config;
    return {
      config,
      data: { token: 'test-token', tipo: 'Bearer', id: 1, nome: 'Admin', email: 'admin@escola.com', perfil: 'ADMIN' },
      headers: {},
      status: 200,
      statusText: 'OK',
    };
  };

  try {
    const user = await login({ email: 'admin@escola.com', senha: 'senha-segura' });

    assert.equal(request.url, '/auth/login');
    assert.equal(request.baseURL, 'https://aluno-online-1.onrender.com');
    assert.equal(loginApi.interceptors.request.handlers.length, 0);
    assert.deepEqual(JSON.parse(request.data), { email: 'admin@escola.com', senha: 'senha-segura' });
    assert.equal(user.role, 'gestao');
    assert.equal(storedValues.get('authToken'), 'test-token');
    assert.deepEqual([...storedValues.keys()], ['authToken']);

    const authorize = api.interceptors.request.handlers[0].fulfilled;
    const config = await authorize({ headers: {} });
    assert.equal(config.headers.Authorization, 'Bearer test-token');

    logout();
    assert.equal(storedValues.has('authToken'), false);
  } finally {
    loginApi.defaults.adapter = previousAdapter;
    if (previousStorage) {
      Object.defineProperty(globalThis, 'sessionStorage', previousStorage);
    } else {
      delete globalThis.sessionStorage;
    }
  }
});
