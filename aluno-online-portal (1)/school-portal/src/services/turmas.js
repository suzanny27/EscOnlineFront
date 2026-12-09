import api, { listAllPages } from './api.js';

export const listarTurmas = () => listAllPages('/turmas');

export async function cadastrarTurma(payload) {
  const { data } = await api.post('/turmas', payload);
  return data;
}

export async function atualizarTurma(id, payload) {
  const { data } = await api.put(`/turmas/${id}`, payload);
  return data;
}

export const excluirTurma = (id) => api.delete(`/turmas/${id}`);
