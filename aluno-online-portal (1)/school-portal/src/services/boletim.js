import api from './api.js';

export async function buscarBoletim(matricula) {
  const { data } = await api.get(`/boletins/aluno/${matricula}/notas`);
  return data;
}

export async function buscarBoletimConceito(matricula) {
  const { data } = await api.get(`/boletins/aluno/${matricula}/conceito`);
  return data;
}
