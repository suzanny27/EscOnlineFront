import assert from 'node:assert/strict';
import test from 'node:test';
import api from '../src/services/api.js';
import { listarAlunos } from '../src/services/alunos.js';
import { buscarBoletim } from '../src/services/boletim.js';
import { cadastrarDiretor, listarDiretores } from '../src/services/cadastros.js';
import { enviarAtestado, listarAtestados } from '../src/services/atestados.js';
import { listarNotasDoAluno } from '../src/services/notas.js';
import { authManagementApi } from '../src/services/api.js';
import { cadastrarUsuario } from '../src/services/usuarios.js';

test('student services use the requested boletim and notas routes', async () => {
  const originalGet = api.get;
  const requests = [];
  api.get = async (path) => {
    requests.push(path);
    return { data: path.includes('/boletins/') ? { disciplinas: [] } : [] };
  };

  try {
    await buscarBoletim(123);
    await listarNotasDoAluno(123);

    assert.deepEqual(requests, [
      '/boletins/aluno/123/notas',
      '/notas/aluno/123',
    ]);
  } finally {
    api.get = originalGet;
  }
});

test('paginated cadastro services read every content page', async () => {
  const originalGet = api.get;
  const requests = [];
  api.get = async (path, { params }) => {
    requests.push({ path, page: params.page });
    return {
      data: params.page === 0
        ? { content: [{ id: 1 }], totalPages: 2 }
        : { content: [{ id: 2 }], totalPages: 2 },
    };
  };

  try {
    assert.deepEqual(await listarAlunos(), [{ id: 1 }, { id: 2 }]);
    assert.deepEqual(requests, [
      { path: '/alunos', page: 0 },
      { path: '/alunos', page: 1 },
    ]);
  } finally {
    api.get = originalGet;
  }
});

test('management services use backend director routes and supported fields', async () => {
  const originalGet = api.get;
  const originalPost = api.post;
  const requests = [];
  api.get = async (path) => {
    requests.push({ method: 'GET', path });
    return { data: { content: [], totalPages: 0 } };
  };
  api.post = async (path, body) => {
    requests.push({ method: 'POST', path, body });
    return { data: body };
  };

  try {
    await listarDiretores();
    await cadastrarDiretor({ nome: 'Direção', email: 'direcao@example.test', telefone: null });
    assert.deepEqual(requests, [
      { method: 'GET', path: '/diretores' },
      {
        method: 'POST',
        path: '/diretores',
        body: { nome: 'Direção', email: 'direcao@example.test', telefone: null },
      },
    ]);
  } finally {
    api.get = originalGet;
    api.post = originalPost;
  }
});

test('user registration service sends the account fields for a school profile', async () => {
  const originalPost = authManagementApi.post;
  const payload = {
    nome: 'Aluna Exemplo',
    email: 'aluna@example.test',
    senha: 'senha-minima-123',
    perfil: 'ALUNO',
    perfilId: 456,
  };
  let request;
  authManagementApi.post = async (path, body) => {
    request = { path, body };
    return { data: { id: 2, ...body } };
  };

  try {
    const user = await cadastrarUsuario(payload);
    assert.deepEqual(request, { path: '/auth/usuarios', body: payload });
    assert.equal(user.perfilId, 456);
  } finally {
    authManagementApi.post = originalPost;
  }
});

test('certificate services use the upload and list routes with multipart fields', async () => {
  const originalGet = api.get;
  const originalPost = api.post;
  const requests = [];
  api.get = async (path) => {
    requests.push({ method: 'GET', path });
    return { data: [] };
  };
  api.post = async (path, body) => {
    requests.push({ method: 'POST', path, body });
    return { data: 'ok' };
  };

  try {
    const arquivo = new Blob(['pdf'], { type: 'application/pdf' });
    await enviarAtestado({ arquivo, matricula: 123, professorId: 7 });
    await listarAtestados();

    assert.equal(requests[0].method, 'POST');
    assert.equal(requests[0].path, '/Atestados/upload');
    assert.equal(requests[0].body.get('arquivo').type, 'application/pdf');
    assert.equal(requests[0].body.get('arquivo').size, arquivo.size);
    assert.equal(requests[0].body.get('matricula'), '123');
    assert.equal(requests[0].body.get('professorId'), '7');
    assert.deepEqual(requests[1], { method: 'GET', path: '/Atestados/' });
  } finally {
    api.get = originalGet;
    api.post = originalPost;
  }
});
