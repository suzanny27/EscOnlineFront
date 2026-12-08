import assert from 'node:assert/strict';
import test from 'node:test';
import api, { loginApi } from '../src/services/api.js';

test('API clients use the Render origin without an API suffix by default', () => {
  assert.equal(api.defaults.baseURL, 'https://aluno-online-1.onrender.com');
  assert.equal(loginApi.defaults.baseURL, 'https://aluno-online-1.onrender.com');
});

test('API request interceptor adds /api once and preserves explicit API paths', async () => {
  const prefixApiPath = api.interceptors.request.handlers[0].fulfilled;
  const studentRequest = await prefixApiPath({ url: '/alunos', headers: {} });
  const occurrenceRequest = await prefixApiPath({ url: '/api/ocorrencias', headers: {} });

  assert.equal(studentRequest.url, '/api/alunos');
  assert.equal(occurrenceRequest.url, '/api/ocorrencias');
  assert.equal(api.getUri({ url: studentRequest.url }), 'https://aluno-online-1.onrender.com/api/alunos');
});

test('API client provides a useful message for an expired or invalid session', async () => {
  const reject = api.interceptors.response.handlers[0].rejected;
  await assert.rejects(
    reject({ response: { status: 401, data: {} } }),
    { message: 'Sua sessão expirou ou não está autenticada. Faça login novamente.' },
  );
});

test('API client explains forbidden requests as a profile permission issue', async () => {
  const reject = api.interceptors.response.handlers[0].rejected;
  await assert.rejects(
    reject({ response: { status: 403, data: {} } }),
    { message: 'Seu perfil não tem permissão para realizar esta ação.' },
  );
});
