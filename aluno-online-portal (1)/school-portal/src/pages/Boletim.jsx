import React, { useEffect, useState } from 'react';
import { buscarBoletim } from '../services/boletim.js';
import { listarNotasDoAluno } from '../services/notas.js';

export default function Boletim() {
  const [boletim, setBoletim] = useState(null);
  const [notas, setNotas] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const matriculaConsulta = String(import.meta.env?.VITE_TEST_MATRICULA || '').trim();

  useEffect(() => {
    let ativo = true;

    async function carregar() {
      setCarregando(true);
      setErro('');
      setBoletim(null);
      setNotas([]);

      try {
        if (!/^\d+$/.test(matriculaConsulta)) {
          setErro('Configure VITE_TEST_MATRICULA com uma matrícula válida para consultar o boletim.');
          return;
        }

        const [dadosBoletim, notasAluno] = await Promise.all([
          buscarBoletim(matriculaConsulta),
          listarNotasDoAluno(matriculaConsulta),
        ]);
        if (ativo) {
          setBoletim(dadosBoletim);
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

  if (carregando) {
    return <p className="text-sm text-slate-400">Carregando boletim...</p>;
  }

  if (erro || !boletim) {
    return (
      <div className="bg-white rounded-xl2 shadow-card p-6 text-center text-sm text-slate-400">
        {erro || 'Boletim indisponível.'}
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl2 shadow-card overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100">
        <p className="font-bold text-slate-800">{boletim.nome}</p>
        <p className="text-xs text-slate-400">{boletim.turma}</p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-100 text-left text-slate-400">
              <th className="px-5 py-3 font-semibold">Disciplina</th>
              <th className="px-4 py-3 font-semibold text-center">Notas</th>
              <th className="px-4 py-3 font-semibold text-center">Média</th>
            </tr>
          </thead>
          <tbody>
            {(boletim.disciplinas || []).map((d) => (
              <tr key={d.disciplina} className="border-b border-slate-50 hover:bg-slate-50">
                <td className="px-5 py-3 font-medium text-slate-700">{d.disciplina}</td>
                <td className="px-4 py-3 text-center text-slate-500">
                  {d.notas.join(' · ')}
                </td>
                <td className="px-4 py-3 text-center font-bold text-brand-600">{d.media}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="px-5 py-3 border-t border-slate-100 text-right text-sm">
        <span className="text-slate-400">Média geral: </span>
        <span className="font-bold text-slate-800">{boletim.mediaGeral}</span>
      </div>

      <div className="border-t border-slate-100 px-5 py-4">
        <h2 className="mb-3 text-sm font-bold text-slate-800">Notas registradas</h2>
        {notas.length === 0 ? (
          <p className="text-sm text-slate-400">Nenhuma nota individual encontrada.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {notas.map((nota) => (
              <li key={nota.idNota} className="flex flex-wrap justify-between gap-2 py-2 text-sm">
                <span className="text-slate-600">
                  {nota.disciplina?.nome || 'Disciplina'} · {nota.bimestre}º bimestre
                </span>
                <span className="font-semibold text-slate-800">{nota.valor}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
