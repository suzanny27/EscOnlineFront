import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import EmptyState from './EmptyState';
import { buscarFrequencia } from '../services/Faltasservice';

const MONTHS = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];

function monthKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export default function FrequenciaAluno({ matricula }) {
  const [visibleMonth, setVisibleMonth] = useState(() => {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), 1);
  });
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const mes = monthKey(visibleMonth);
  const matriculaValida = /^\d+$/.test(String(matricula ?? ''));

  useEffect(() => {
    let active = true;
    if (!matriculaValida) {
      setAttendance([]);
      setError('O servidor não informou a matrícula do aluno vinculado a esta conta.');
      setLoading(false);
      return () => { active = false; };
    }

    setLoading(true);
    setError('');
    buscarFrequencia(matricula, mes)
      .then((dados) => {
        if (active) setAttendance(dados);
      })
      .catch((cause) => {
        if (!active) return;
        setAttendance([]);
        setError(cause.response?.data?.message || cause.message || 'Não foi possível carregar a frequência.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [matricula, matriculaValida, mes]);

  function navigateMonth(offset) {
    setVisibleMonth((current) => new Date(current.getFullYear(), current.getMonth() + offset, 1));
  }

  return (
    <div className="overflow-hidden rounded-xl2 bg-white shadow-card">
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
        <h2 className="text-sm font-bold text-slate-700">Frequência</h2>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => navigateMonth(-1)} aria-label="Mês anterior" className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"><ChevronLeft size={17} /></button>
          <span className="min-w-24 text-center text-xs font-bold uppercase text-slate-600">{MONTHS[visibleMonth.getMonth()]} {visibleMonth.getFullYear()}</span>
          <button type="button" onClick={() => navigateMonth(1)} aria-label="Próximo mês" className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"><ChevronRight size={17} /></button>
        </div>
      </div>
      <div className="p-5 md:p-6">
        {loading && <p role="status" className="py-8 text-center text-sm text-slate-400">Carregando frequência...</p>}
        {!loading && error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
        {!loading && !error && attendance.length === 0 && <EmptyState message="Nenhuma falta registrada neste mês." />}
        {!loading && !error && attendance.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-slate-400">
                  <th className="w-32 py-2 pr-4 font-semibold">Faltas mensais</th>
                  <th className="px-4 py-2 font-semibold">Disciplina e ocorrências</th>
                </tr>
              </thead>
              <tbody>
                {attendance.map((row) => (
                  <React.Fragment key={row.disciplina}>
                    <tr className="border-b border-slate-50">
                      <td className="py-3 pr-4 font-bold text-rose-600">{row.faltas?.length ?? 0}</td>
                      <td className="px-4 py-3 text-xs font-semibold uppercase text-slate-700">{row.disciplina}</td>
                    </tr>
                    {(row.faltas ?? []).map((falta) => (
                      <tr key={falta.id} className="border-b border-slate-50 text-xs text-slate-500">
                        <td className="py-2 pr-4">{falta.data}</td>
                        <td className="px-4 py-2">{falta.justificativa || 'Falta não justificada'}</td>
                      </tr>
                    ))}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
