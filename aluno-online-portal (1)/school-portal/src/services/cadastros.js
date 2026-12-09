import api, { listAllPages } from './api.js';

export const listarProfessores = () => listAllPages('/professores');
export const listarResponsaveis = () => listAllPages('/responsaveis');
export const listarCoordenadores = () => listAllPages('/coordenadores');
export const listarDiretores = () => listAllPages('/diretores');
export const listarSecretarios = () => listAllPages('/secretarios');

export async function cadastrarProfessor(payload) {
  const { data } = await api.post('/professores', payload);
  return data;
}

export async function cadastrarResponsavel(payload) {
  const { data } = await api.post('/responsaveis', payload);
  return data;
}

export async function cadastrarCoordenador(payload) {
  const { data } = await api.post('/coordenadores', payload);
  return data;
}

export async function cadastrarDiretor(payload) {
  const { data } = await api.post('/diretores', payload);
  return data;
}

export async function cadastrarSecretario(payload) {
  const { data } = await api.post('/secretarios', payload);
  return data;
}

export const excluirProfessor = (id) => api.delete(`/professores/${id}`);
export const excluirResponsavel = (id) => api.delete(`/responsaveis/${id}`);
export const excluirCoordenador = (id) => api.delete(`/coordenadores/${id}`);
export const excluirDiretor = (id) => api.delete(`/diretores/${id}`);
export const excluirSecretario = (id) => api.delete(`/secretarios/${id}`);
