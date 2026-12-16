import React, { useEffect, useState } from 'react';
import EmptyState from '../components/EmptyState';
import { listarNotasDoAluno, resumirNotasPorDisciplina } from '../services/notas.js';

function formatNota(valor) {
  return valor == null
    ? '—'
    : new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 }).format(valor);
}

export default function Boletim({ matricula }) {
  const [notas, setNotas] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const matriculaConsulta = String(matricula ?? '').trim();

  useEffect(() => {
    let ativo = true;

    async function carregar() {
      setCarregando(true);
      setErro('');
      setNotas([]);

      try {
        if (!/^\d+$/.test(matriculaConsulta)) {
          setErro('Não foi possível identificar uma matrícula válida para consultar o boletim.');
          return;
        }

        const notasAluno = await listarNotasDoAluno(matriculaConsulta);
        if (ativo) {
          setNotas(notasAluno);
        }
      } catch (e) {
        if (ativo) {
          setErro(e.response?.data?.message || e.message || 'Não foi possível carregar boletim e notas.');
        }
      } finally {
        if (ativo) setCarregando(false);
      }
    }

    void carregar();
    return () => { ativo = false; };
  }, [matriculaConsulta]);

  const resumo = resumirNotasPorDisciplina(notas);

  if (carregando) {
    return <p className="text-sm text-slate-400">Carregando boletim...</p>;
  }

  if (erro) {
    return (
      <div role="alert" className="rounded-xl2 bg-white p-6 text-center text-sm text-rose-700 shadow-card">
        {erro}
      </div>
    );
  }

  if (resumo.disciplinas.length === 0) {
    return <div className="rounded-xl2 bg-white shadow-card"><EmptyState message="Nenhuma nota registrada para este aluno." /></div>;
  }

  return (
    <div className="bg-white rounded-xl2 shadow-card overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100">
        <p className="font-bold text-slate-800">Notas por disciplina</p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-100 text-left text-slate-400">
              <th className="px-5 py-3 font-semibold">Disciplina</th>
              {[1, 2, 3, 4].map((bimestre) => (
                <th key={bimestre} className="px-4 py-3 text-center font-semibold">{bimestre}º bimestre</th>
              ))}
              <th className="px-4 py-3 font-semibold text-center">Média</th>
            </tr>
          </thead>
          <tbody>
            {resumo.disciplinas.map((disciplina) => (
              <tr key={disciplina.id} className="border-b border-slate-50 hover:bg-slate-50">
                <td className="px-5 py-3 font-medium text-slate-700">{disciplina.nome}</td>
                {disciplina.bimestres.map((nota, index) => (
                  <td key={index} className="px-4 py-3 text-center text-slate-500">{formatNota(nota)}</td>
                ))}
                <td className="px-4 py-3 text-center font-bold text-brand-600">{formatNota(disciplina.media)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="px-5 py-3 border-t border-slate-100 text-right text-sm">
        <span className="text-slate-400">Média geral: </span>
        <span className="font-bold text-slate-800">{formatNota(resumo.mediaGeral)}</span>
      </div>
    </div>
  );
}
