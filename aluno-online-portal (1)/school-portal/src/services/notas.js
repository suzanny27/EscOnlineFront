import api from './api.js';

export async function listarNotas() {
  const { data } = await api.get('/notas');
  if (!Array.isArray(data)) {
    throw new Error('A API retornou um formato inesperado para as notas.');
  }
  return data;
}

export async function listarNotasDoAluno(matricula) {
  const { data } = await api.get(`/notas/aluno/${matricula}`);
  if (!Array.isArray(data)) {
    throw new Error('A API retornou um formato inesperado para as notas do aluno.');
  }
  return data;
}

export async function cadastrarNota(payload) {
  const { data } = await api.post('/notas', payload);
  return data;
}

export const excluirNota = (id) => api.delete(`/notas/${id}`);
