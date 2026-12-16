import api from './api.js';

export async function buscarProfessor(id) {
  const { data } = await api.get(`/professores/${id}`);
  return data;
}

export async function listarTurmasProfessor(id) {
  let data;
  try {
    ({ data } = await api.get(`/professores/${id}/turmas`));
  } catch (cause) {
    if ([404, 405].includes(cause.response?.status)) {
      const error = new Error('Recurso ainda indisponível no servidor');
      error.cause = cause;
      error.response = cause.response;
      throw error;
    }
    throw cause;
  }

  if (!Array.isArray(data)) {
    throw new Error('A API retornou um formato inesperado para as turmas do professor.');
  }
  return data;
}
