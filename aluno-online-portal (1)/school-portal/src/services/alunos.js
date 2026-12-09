import api, { listAllPages } from './api.js';

export const listarAlunos = () => listAllPages('/alunos');

export async function buscarAluno(matricula) {
  const { data } = await api.get(`/alunos/${matricula}`);
  return data;
}

export async function cadastrarAluno(payload) {
  const { data } = await api.post('/alunos', payload);
  return data;
}

export const excluirAluno = (matricula) => api.delete(`/alunos/${matricula}`);
