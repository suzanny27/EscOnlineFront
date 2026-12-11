import assert from 'node:assert/strict';
import test from 'node:test';
import api from '../src/services/api.js';
import {
  atualizarEventoLetivo,
  cadastrarEventoLetivo,
  excluirEventoLetivo,
  listarEventosLetivos,
} from '../src/services/calendario.js';

const originalGet = api.get;
const originalPost = api.post;
const originalPut = api.put;
const originalDelete = api.delete;

test('calendar service reads annual events and sends event changes to the backend', async () => {
  const requests = [];
  const evento = { id: 8, data: '2026-03-12', titulo: 'Reunião', tipo: 'Evento', descricao: 'Descrição' };
  api.get = async (path, config) => {
    requests.push({ method: 'GET', path, config });
    return { data: [evento] };
  };
  api.post = async (path, body) => {
    requests.push({ method: 'POST', path, body });
    return { data: evento };
  };
  api.put = async (path, body) => {
    requests.push({ method: 'PUT', path, body });
    return { data: evento };
  };
  api.delete = async (path) => {
    requests.push({ method: 'DELETE', path });
    return { data: null };
  };

  try {
    assert.deepEqual(await listarEventosLetivos(2026), [evento]);
    assert.deepEqual(await cadastrarEventoLetivo(evento), evento);
    assert.deepEqual(await atualizarEventoLetivo(evento.id, evento), evento);
    assert.equal(await excluirEventoLetivo(evento.id), null);
    assert.deepEqual(requests, [
      { method: 'GET', path: '/calendario-letivo', config: { params: { ano: 2026 } } },
      { method: 'POST', path: '/calendario-letivo', body: evento },
      { method: 'PUT', path: '/calendario-letivo/8', body: evento },
      { method: 'DELETE', path: '/calendario-letivo/8' },
    ]);
  } finally {
    api.get = originalGet;
    api.post = originalPost;
    api.put = originalPut;
    api.delete = originalDelete;
  }
});

test('calendar service reports unavailable backend resources for 404 and 405 responses', async () => {
  api.get = async () => {
    const error = new Error('Not found');
    error.response = { status: 404 };
    throw error;
  };

  try {
    await assert.rejects(listarEventosLetivos(2026), {
      message: 'Recurso ainda indisponível no servidor',
    });
  } finally {
    api.get = originalGet;
  }

  api.post = async () => {
    const error = new Error('Method not allowed');
    error.response = { status: 405 };
    throw error;
  };

  try {
    await assert.rejects(cadastrarEventoLetivo({}), {
      message: 'Recurso ainda indisponível no servidor',
    });
  } finally {
    api.post = originalPost;
  }
});
