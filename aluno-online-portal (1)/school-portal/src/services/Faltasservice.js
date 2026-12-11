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

export async function buscarFrequencia(matricula, mes) {
  const data = await requestData(() =>
    api.get(`/frequencia/aluno/${matricula}`, { params: { mes } }));
  if (!Array.isArray(data)) {
    throw new Error('A API retornou um formato inesperado para a frequência.');
  }
  return data;
}

export async function lancarFrequencia(payload) {
  const data = await requestData(() => api.post('/frequencia', payload));
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('A API retornou um formato inesperado para a frequência registrada.');
  }
  return data;
}

export async function buscarBoletim(matricula) {
  const { data } = await api.get(`/boletins/aluno/${matricula}/notas`);
  return data;
}
