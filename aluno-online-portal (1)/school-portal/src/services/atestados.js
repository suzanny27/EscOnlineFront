import api from './api.js';

export async function listarAtestados() {
  const { data } = await api.get('/Atestados/');
  if (!Array.isArray(data)) {
    throw new Error('A API retornou um formato inesperado para os atestados.');
  }
  return data;
}

export async function enviarAtestado({ arquivo, matricula, professorId }) {
  const formData = new FormData();
  formData.append('arquivo', arquivo);
  formData.append('matricula', String(matricula));
  if (professorId != null) formData.append('professorId', String(professorId));

  const { data } = await api.post('/Atestados/upload', formData);
  return data;
}

export const excluirAtestado = (id) => api.delete(`/Atestados/${id}`);
