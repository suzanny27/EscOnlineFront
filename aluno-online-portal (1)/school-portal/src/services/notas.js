import api from './api.js';

export async function listarNotas() {
  const { data } = await api.get('/notas');
  if (!Array.isArray(data)) {
    throw new Error('A API retornou um formato inesperado para as notas.');
  }
  return data;
}

export async function listarNotasDoAluno(matricula) {
  const { data } = await api.get(`/notas/aluno/${matricula}`);
  if (!Array.isArray(data)) {
    throw new Error('A API retornou um formato inesperado para as notas do aluno.');
  }
  return data;
}

export function resumirNotasPorDisciplina(notas) {
  const disciplinas = new Map();
  let totalNotas = 0;
  let somaGeral = 0;

  notas.forEach((nota) => {
    const bimestre = Number.parseInt(String(nota.bimestre ?? ''), 10);
    const textoValor = String(nota.valor ?? '').trim().replace(',', '.');
    const valor = textoValor ? Number(textoValor) : Number.NaN;
    const nome = String(nota.disciplina?.nome ?? '').trim();
    if (!nome || !Number.isInteger(bimestre) || bimestre < 1 || bimestre > 4 || !Number.isFinite(valor)) {
      return;
    }

    const id = nota.disciplina?.idDisciplina ?? nome;
    if (!disciplinas.has(id)) {
      disciplinas.set(id, {
        id,
        nome,
        somas: [0, 0, 0, 0],
        quantidades: [0, 0, 0, 0],
        soma: 0,
        quantidade: 0,
      });
    }

    const disciplina = disciplinas.get(id);
    disciplina.somas[bimestre - 1] += valor;
    disciplina.quantidades[bimestre - 1] += 1;
    disciplina.soma += valor;
    disciplina.quantidade += 1;
    somaGeral += valor;
    totalNotas += 1;
  });

  return {
    disciplinas: [...disciplinas.values()]
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
      .map((disciplina) => ({
        id: disciplina.id,
        nome: disciplina.nome,
        bimestres: disciplina.somas.map((soma, index) => (
          disciplina.quantidades[index] > 0 ? soma / disciplina.quantidades[index] : null
        )),
        media: disciplina.quantidade > 0 ? disciplina.soma / disciplina.quantidade : null,
      })),
    mediaGeral: totalNotas > 0 ? somaGeral / totalNotas : null,
  };
}

export async function cadastrarNota(payload) {
  const { data } = await api.post('/notas', payload);
  return data;
}

export const excluirNota = (id) => api.delete(`/notas/${id}`);
