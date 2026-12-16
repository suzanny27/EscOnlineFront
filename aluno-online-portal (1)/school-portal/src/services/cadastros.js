import api, { listAllPages } from './api.js';

export const listarProfessores = () => listAllPages('/professores');
export const listarResponsaveis = () => listAllPages('/responsaveis');
export const listarCoordenadores = () => listAllPages('/coordenadores');
export const listarDiretores = () => listAllPages('/diretores');
export const listarSecretarios = () => listAllPages('/secretarios');

function cadastroError(cause, tipo) {
  const status = cause.response?.status;
  const apiMessage = cause.response?.data?.message;
  const messages = {
    400: 'Verifique os dados informados.',
    401: 'Sua sessão expirou ou não está autenticada. Faça login novamente.',
    403: 'Sem permissão para acessar este recurso',
    500: 'Erro interno do servidor.',
  };
  const message = status === 409
    ? 'Este e-mail já está em uso.'
    : [404, 405].includes(status)
      ? 'Recurso ainda indisponível no servidor'
      : apiMessage || messages[status] || cause.message
        || `Não foi possível cadastrar ${tipo}. Tente novamente.`;
  const error = new Error(message);
  if (status) error.response = { status, data: { message } };
  return error;
}

export async function cadastrarProfessor(payload) {
  try {
    const { data } = await api.post('/professores', payload);
    return data;
  } catch (cause) {
    throw cadastroError(cause, 'o professor');
  }
}

export async function cadastrarResponsavel(payload) {
  try {
    const { data } = await api.post('/responsaveis', payload);
    return data;
  } catch (cause) {
    throw cadastroError(cause, 'o responsável');
  }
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
