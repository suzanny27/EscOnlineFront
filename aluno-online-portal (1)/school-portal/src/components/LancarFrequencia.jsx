import React, { useEffect, useMemo, useState } from 'react';
import { Save } from 'lucide-react';
import EmptyState from './EmptyState';
import { listarAlunos } from '../services/alunos.js';
import { lancarFrequencia } from '../services/Faltasservice';
import { listarTurmasProfessor } from '../services/professores.js';

function todayKey() {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
}

export default function LancarFrequencia({ professorId }) {
  const [vinculos, setVinculos] = useState([]);
  const [alunos, setAlunos] = useState([]);
  const [idTurma, setIdTurma] = useState('');
  const [idDisciplina, setIdDisciplina] = useState('');
  const [matricula, setMatricula] = useState('');
  const [data, setData] = useState(todayKey);
  const [presente, setPresente] = useState('false');
  const [justificativa, setJustificativa] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;
    if (!/^\d+$/.test(String(professorId ?? ''))) {
      setError('Não foi possível identificar o professor da sessão.');
      setLoading(false);
      return () => { active = false; };
    }

    setLoading(true);
    setError('');
    Promise.all([listarTurmasProfessor(professorId), listarAlunos()])
      .then(([vinculosApi, alunosApi]) => {
        if (!active) return;
        setVinculos(vinculosApi);
        setAlunos(alunosApi);
        setIdTurma(String(vinculosApi[0]?.turma?.idTurma ?? ''));
        setIdDisciplina(String(vinculosApi[0]?.disciplina?.idDisciplina ?? ''));
      })
      .catch((cause) => {
        if (active) setError(cause.response?.data?.message || cause.message || 'Não foi possível carregar os vínculos do professor.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [professorId]);

  const turmas = useMemo(() => {
    const porId = new Map();
    vinculos.forEach(({ turma }) => {
      if (turma?.idTurma != null) porId.set(String(turma.idTurma), turma);
    });
    return [...porId.values()];
  }, [vinculos]);

  const disciplinas = useMemo(() => {
    const porId = new Map();
    vinculos
      .filter((vinculo) => String(vinculo.turma?.idTurma) === idTurma)
      .forEach(({ disciplina }) => {
        if (disciplina?.idDisciplina != null) porId.set(String(disciplina.idDisciplina), disciplina);
      });
    return [...porId.values()];
  }, [idTurma, vinculos]);

  const alunosDaTurma = useMemo(
    () => alunos.filter((aluno) => String(aluno.turma?.idTurma) === idTurma),
    [alunos, idTurma],
  );

  useEffect(() => {
    if (!disciplinas.some((disciplina) => String(disciplina.idDisciplina) === idDisciplina)) {
      setIdDisciplina(String(disciplinas[0]?.idDisciplina ?? ''));
    }
  }, [disciplinas, idDisciplina]);

  useEffect(() => {
    if (!alunosDaTurma.some((aluno) => String(aluno.matricula) === matricula)) {
      setMatricula(String(alunosDaTurma[0]?.matricula ?? ''));
    }
  }, [alunosDaTurma, matricula]);

  async function salvar(event) {
    event.preventDefault();
    setError('');
    setMessage('');
    if (!idTurma || !idDisciplina || !matricula || !data) {
      setError('Selecione uma turma, disciplina, aluno e data válidos.');
      return;
    }

    setSaving(true);
    try {
      const registro = await lancarFrequencia({
        matricula: Number(matricula),
        disciplinaId: Number(idDisciplina),
        data,
        presente: presente === 'true',
        justificativa: justificativa.trim() || null,
      });
      setMessage(`Frequência registrada no servidor${registro.id != null ? ` (registro #${registro.id})` : ''}.`);
      setJustificativa('');
    } catch (cause) {
      setError(cause.response?.data?.message || cause.message || 'Não foi possível registrar a frequência.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p role="status" className="rounded-xl2 bg-white p-5 text-sm text-slate-500 shadow-card">Carregando turmas e alunos...</p>;

  return (
    <div className="space-y-5">
      {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
      {!error && vinculos.length === 0 ? <div className="rounded-xl2 bg-white p-5 shadow-card"><EmptyState message="Nenhuma turma e disciplina vinculada ao professor." /></div> : null}
      {!error && vinculos.length > 0 && (
        <form onSubmit={salvar} className="grid gap-4 rounded-xl2 bg-white p-5 shadow-card sm:grid-cols-2">
          <label className="block text-xs font-semibold text-slate-500">
            Turma
            <select required value={idTurma} onChange={(event) => setIdTurma(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700">
              {turmas.map((turma) => <option key={turma.idTurma} value={String(turma.idTurma)}>{turma.anoSerie} · {turma.nome}</option>)}
            </select>
          </label>
          <label className="block text-xs font-semibold text-slate-500">
            Disciplina
            <select required value={idDisciplina} onChange={(event) => setIdDisciplina(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700">
              {disciplinas.map((disciplina) => <option key={disciplina.idDisciplina} value={String(disciplina.idDisciplina)}>{disciplina.nome}</option>)}
            </select>
          </label>
          <label className="block text-xs font-semibold text-slate-500">
            Aluno
            <select required value={matricula} onChange={(event) => setMatricula(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700">
              {alunosDaTurma.map((aluno) => <option key={aluno.matricula} value={String(aluno.matricula)}>{aluno.nome} · {aluno.matricula}</option>)}
            </select>
          </label>
          <label className="block text-xs font-semibold text-slate-500">
            Data
            <input required type="date" value={data} onChange={(event) => setData(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700" />
          </label>
          <label className="block text-xs font-semibold text-slate-500">
            Presença
            <select value={presente} onChange={(event) => setPresente(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700">
              <option value="false">Falta</option>
              <option value="true">Presente</option>
            </select>
          </label>
          <label className="block text-xs font-semibold text-slate-500">
            Justificativa
            <input value={justificativa} onChange={(event) => setJustificativa(event.target.value)} maxLength={1000} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700" />
          </label>
          {message && <p role="status" className="text-sm text-emerald-700 sm:col-span-2">{message}</p>}
          <div className="sm:col-span-2">
            <button disabled={saving || !alunosDaTurma.length} className="inline-flex items-center gap-2 rounded-lg bg-brand-400 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-500 disabled:cursor-not-allowed disabled:opacity-50">
              <Save size={16} />{saving ? 'Salvando...' : 'Registrar frequência'}
            </button>
            {!alunosDaTurma.length && <p className="mt-2 text-sm text-slate-500">A turma selecionada não possui alunos cadastrados.</p>}
          </div>
        </form>
      )}
    </div>
  );
}
