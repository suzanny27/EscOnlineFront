import api from './api.js';

async function requestData(request) {
  try {
    const { data } = await request();
    return data;
  } catch (cause) {
    if ([404, 405].includes(cause.response?.status)) {
      const error = new Error('Recurso ainda indisponível no servidor');
      error.cause = cause;
      error.response = cause.response;
      throw error;
    }
    throw cause;
  }
}

export async function listarEventosLetivos(ano) {
  const data = await requestData(() => api.get('/calendario-letivo', { params: { ano } }));
  if (!Array.isArray(data)) {
    throw new Error('A API retornou um formato inesperado para os eventos do calendário.');
  }
  return data;
}

export const cadastrarEventoLetivo = (payload) =>
  requestData(() => api.post('/calendario-letivo', payload));

export const atualizarEventoLetivo = (id, payload) =>
  requestData(() => api.put(`/calendario-letivo/${id}`, payload));

export const excluirEventoLetivo = (id) =>
  requestData(() => api.delete(`/calendario-letivo/${id}`));
