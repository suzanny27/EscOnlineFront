import assert from 'node:assert/strict';
import test from 'node:test';
import api, { loginApi } from '../src/services/api.js';

test('API client uses the production origin and one /api prefix by default', () => {
  assert.equal(api.defaults.baseURL, 'https://aluno-online-1.onrender.com/api');
  assert.equal(api.defaults.baseURL.includes('/api/api'), false);
  assert.equal(api.defaults.baseURL.includes('localhost'), false);
  assert.equal(loginApi.defaults.baseURL, 'https://aluno-online-1.onrender.com');
});

test('API client provides a useful message for an expired or invalid session', async () => {
  const reject = api.interceptors.response.handlers[0].rejected;
  await assert.rejects(
    reject({ response: { status: 401, data: {} } }),
    { message: 'Credenciais inválidas ou sessão expirada.' },
  );
});
