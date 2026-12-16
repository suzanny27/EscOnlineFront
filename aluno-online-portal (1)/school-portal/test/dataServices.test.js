import assert from 'node:assert/strict';
import test from 'node:test';
import api from '../src/services/api.js';
import { buscarAluno, listarAlunos } from '../src/services/alunos.js';
import { buscarBoletim } from '../src/services/boletim.js';
import {
  cadastrarDiretor,
  cadastrarProfessor,
  cadastrarResponsavel,
  listarDiretores,
} from '../src/services/cadastros.js';
import { enviarAtestado, excluirAtestado, listarAtestados } from '../src/services/atestados.js';
import { listarNotasDoAluno, resumirNotasPorDisciplina } from '../src/services/notas.js';
import { authManagementApi } from '../src/services/api.js';
import { cadastrarUsuario } from '../src/services/usuarios.js';
import { buscarFrequencia, lancarFrequencia } from '../src/services/Faltasservice.js';
import { buscarProfessor, listarTurmasProfessor } from '../src/services/professores.js';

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

test('individual student and teacher profiles use their own API routes', async () => {
  const originalGet = api.get;
  const requests = [];
  api.get = async (path) => {
    requests.push(path);
    return { data: { nome: 'Perfil' } };
  };

  try {
    assert.deepEqual(await buscarAluno(123), { nome: 'Perfil' });
    assert.deepEqual(await buscarProfessor(45), { nome: 'Perfil' });
    assert.deepEqual(requests, ['/alunos/123', '/professores/45']);
  } finally {
    api.get = originalGet;
  }
});

test('grades are grouped by subject and term, with averages based only on existing values', () => {
  const resumo = resumirNotasPorDisciplina([
    { disciplina: { idDisciplina: 1, nome: 'Matemática' }, bimestre: 1, valor: 6 },
    { disciplina: { idDisciplina: 1, nome: 'Matemática' }, bimestre: 1, valor: 8 },
    { disciplina: { idDisciplina: 1, nome: 'Matemática' }, bimestre: 3, valor: 9 },
    { disciplina: { idDisciplina: 2, nome: 'Português' }, bimestre: 4, valor: 10 },
    { disciplina: { idDisciplina: 3, nome: 'Ciências' }, bimestre: 2, valor: '' },
    { disciplina: { idDisciplina: 3, nome: 'Ciências' }, bimestre: 5, valor: 10 },
  ]);

  assert.deepEqual(resumo.disciplinas.map(({ nome, bimestres }) => ({ nome, bimestres })), [
    { nome: 'Matemática', bimestres: [7, null, 9, null] },
    { nome: 'Português', bimestres: [null, null, null, 10] },
  ]);
  assert.equal(resumo.disciplinas[0].media, 23 / 3);
  assert.equal(resumo.disciplinas[1].media, 10);
  assert.equal(resumo.mediaGeral, 8.25);
  assert.deepEqual(resumirNotasPorDisciplina([]), { disciplinas: [], mediaGeral: null });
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

test('professor registration sends the access email and password and maps duplicate/unavailable errors', async () => {
  const originalPost = api.post;
  const payload = {
    nome: 'Professor Exemplo',
    cpf: '12345678901',
    email: 'professor@example.test',
    senha: 'segredo-nao-exibir',
    telefone: null,
  };
  let request;
  api.post = async (path, body) => {
    request = { path, body };
    return { data: { idProfessor: 9 } };
  };

  try {
    assert.deepEqual(await cadastrarProfessor(payload), { idProfessor: 9 });
    assert.deepEqual(request, { path: '/professores', body: payload });

    api.post = async () => {
      const error = new Error('Conflict');
      error.response = { status: 409 };
      throw error;
    };
    await assert.rejects(cadastrarProfessor(payload), /Este e-mail já está em uso/);

    api.post = async () => {
      const error = new Error('Method not allowed');
      error.response = { status: 405 };
      throw error;
    };
    await assert.rejects(cadastrarProfessor(payload), /Recurso ainda indisponível no servidor/);

    api.post = async () => {
      const error = new Error(`Rejected ${payload.senha}`);
      error.response = { status: 500 };
      throw error;
    };
    await assert.rejects(cadastrarProfessor(payload), (error) => {
      assert.doesNotMatch(error.message, new RegExp(payload.senha));
      return true;
    });
  } finally {
    api.post = originalPost;
  }
});

test('responsible registration sends the login email and password to the school profile endpoint', async () => {
  const originalPost = api.post;
  const payload = {
    nome: 'Responsável Exemplo',
    cpf: '12345678901',
    email: 'responsavel@example.test',
    senha: 'senha-segura-123',
    telefone: null,
  };
  let request;
  api.post = async (path, body) => {
    request = { path, body };
    return { data: { idResponsavel: 12 } };
  };

  try {
    assert.deepEqual(await cadastrarResponsavel(payload), { idResponsavel: 12 });
    assert.deepEqual(request, { path: '/responsaveis', body: payload });

    api.post = async () => {
      const error = new Error('Conflict');
      error.response = { status: 409, data: { message: 'E-mail duplicado' } };
      throw error;
    };
    await assert.rejects(cadastrarResponsavel(payload), /Este e-mail já está em uso/);
  } finally {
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

test('certificate services use the authenticated monthly contract and multipart fields', async () => {
  const originalGet = api.get;
  const originalPost = api.post;
  const originalDelete = api.delete;
  const requests = [];
  api.get = async (path, config) => {
    requests.push({ method: 'GET', path, config });
    return { data: [] };
  };
  api.post = async (path, body) => {
    requests.push({ method: 'POST', path, body });
    return { data: { id: 8 } };
  };
  api.delete = async (path) => {
    requests.push({ method: 'DELETE', path });
    return { data: 'ok' };
  };

  try {
    const arquivo = new Blob(['pdf'], { type: 'application/pdf' });
    await enviarAtestado({ arquivo, data: '2026-12-10' });
    await listarAtestados('2026-12');
    await excluirAtestado(8);

    assert.equal(requests[0].method, 'POST');
    assert.equal(requests[0].path, '/Atestados/upload');
    assert.equal(requests[0].body.get('arquivo').type, 'application/pdf');
    assert.equal(requests[0].body.get('arquivo').size, arquivo.size);
    assert.equal(requests[0].body.get('data'), '2026-12-10');
    assert.equal(requests[0].body.has('matricula'), false);
    assert.equal(requests[0].body.has('professorId'), false);
    assert.deepEqual(requests[1], {
      method: 'GET',
      path: '/Atestados',
      config: { params: { mes: '2026-12' } },
    });
    assert.deepEqual(requests[2], { method: 'DELETE', path: '/Atestados/8' });
  } finally {
    api.get = originalGet;
    api.post = originalPost;
    api.delete = originalDelete;
  }
});

test('frequency and professor turma services use the backend contracts', async () => {
  const originalGet = api.get;
  const originalPost = api.post;
  const requests = [];
  api.get = async (path, config) => {
    const request = { method: 'GET', path };
    if (config) request.config = config;
    requests.push(request);
    return { data: [] };
  };
  api.post = async (path, body) => {
    requests.push({ method: 'POST', path, body });
    return { data: { id: 4, ...body } };
  };

  const payload = {
    matricula: 123,
    disciplinaId: 5,
    data: '2026-12-10',
    presente: false,
    justificativa: 'Atestado',
  };

  try {
    assert.deepEqual(await buscarFrequencia(123, '2026-12'), []);
    assert.deepEqual(await listarTurmasProfessor(7), []);
    assert.deepEqual(await lancarFrequencia(payload), { id: 4, ...payload });
    assert.deepEqual(requests, [
      { method: 'GET', path: '/frequencia/aluno/123', config: { params: { mes: '2026-12' } } },
      { method: 'GET', path: '/professores/7/turmas' },
      { method: 'POST', path: '/frequencia', body: payload },
    ]);
  } finally {
    api.get = originalGet;
    api.post = originalPost;
  }
});

test('certificate and frequency services report unavailable resources for 404 and 405', async () => {
  const originalGet = api.get;
  const originalPost = api.post;
  api.get = async () => {
    const error = new Error('Not found');
    error.response = { status: 404 };
    throw error;
  };
  api.post = async () => {
    const error = new Error('Method not allowed');
    error.response = { status: 405 };
    throw error;
  };

  try {
    await assert.rejects(listarAtestados('2026-12'), {
      message: 'Recurso ainda indisponível no servidor',
    });
    await assert.rejects(buscarFrequencia(123, '2026-12'), {
      message: 'Recurso ainda indisponível no servidor',
    });
    await assert.rejects(lancarFrequencia({}), {
      message: 'Recurso ainda indisponível no servidor',
    });
  } finally {
    api.get = originalGet;
    api.post = originalPost;
  }
});
