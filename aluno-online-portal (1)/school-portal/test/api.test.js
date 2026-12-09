import assert from 'node:assert/strict';
import test from 'node:test';
import api, { loginApi } from '../src/services/api.js';

test('API client uses VITE_API_URL, prefixes business routes, and adds the bearer token', async () => {
  const originalFetch = globalThis.fetch;
  const originalUrl = process.env.VITE_API_URL;
  const originalStorage = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
  const storedValues = new Map([['authToken', 'test-token']]);
  let request;

  process.env.VITE_API_URL = 'https://api.example.test/api/';
  Object.defineProperty(globalThis, 'sessionStorage', {
    configurable: true,
    value: { getItem: (key) => storedValues.get(key) ?? null },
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
    if (originalStorage) Object.defineProperty(globalThis, 'sessionStorage', originalStorage);
    else delete globalThis.sessionStorage;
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

test('API errors include backend status and a readable permission message', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response('', { status: 403 });

  try {
    await assert.rejects(
      api.get('/notas'),
      (error) => {
        assert.equal(error.response.status, 403);
        assert.equal(error.message, 'Seu perfil não tem permissão para realizar esta ação.');
        return true;
      },
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});
