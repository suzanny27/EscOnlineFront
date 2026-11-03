import assert from 'node:assert/strict';
import test from 'node:test';
import api from '../src/services/api.js';
import { listarAlunos } from '../src/services/schoolApi.js';

const originalGet = api.get;

test('school API reads a list from the expected REST route', async () => {
  const alunos = [{ matricula: 123 }];
  api.get = async (path, config) => {
    assert.equal(path, '/alunos');
    assert.deepEqual(config, { params: { page: 0, size: 100 } });
    return { data: alunos };
  };

  try {
    assert.deepEqual(await listarAlunos(), alunos);
  } finally {
    api.get = originalGet;
  }
});

test('school API loads every page', async () => {
  const requests = [];
  api.get = async (path, config) => {
    requests.push(config.params.page);
    return config.params.page === 0
      ? { data: { content: [{ matricula: 123 }], totalPages: 2 } }
      : { data: { content: [{ matricula: 456 }], totalPages: 2 } };
  };

  try {
    assert.deepEqual(await listarAlunos(), [{ matricula: 123 }, { matricula: 456 }]);
    assert.deepEqual(requests, [0, 1]);
  } finally {
    api.get = originalGet;
  }
});

test('school API rejects an invalid response shape instead of reporting an empty list', async () => {
  api.get = async () => ({ data: { items: [{ matricula: 123 }] } });

  try {
    await assert.rejects(listarAlunos(), /formato inesperado/);
  } finally {
    api.get = originalGet;
  }
});
