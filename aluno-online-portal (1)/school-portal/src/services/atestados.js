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

export async function listarAtestados(mes) {
  const data = await requestData(() => api.get('/Atestados', { params: { mes } }));
  if (!Array.isArray(data)) {
    throw new Error('A API retornou um formato inesperado para os atestados.');
  }
  return data;
}

export const enviarAtestado = ({ arquivo, data }) => {
  const formData = new FormData();
  formData.append('arquivo', arquivo);
  formData.append('data', data);
  return requestData(() => api.post('/Atestados/upload', formData));
};

export const excluirAtestado = (id) =>
  requestData(() => api.delete(`/Atestados/${id}`));
