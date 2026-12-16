import React, { useEffect, useState } from 'react';
import Card from '../components/Card';
import EmptyState from '../components/EmptyState';
import { buscarProfessor, listarTurmasProfessor } from '../services/professores.js';

const PERFIS = {
  professor: 'Professor',
  responsavel: 'Responsável',
  gestao: 'Gestão Escolar',
};

function messageFrom(error) {
  if ([404, 405].includes(error.response?.status)) {
    return 'Recurso ainda indisponível no servidor';
  }
  return error.response?.data?.message || error.message || 'Não foi possível carregar os dados pessoais.';
}

function Campo({ label, value }) {
  return (
    <div className="border-b border-slate-100 py-3 last:border-0">
      <p className="text-xs text-slate-400">{label}</p>
      <p className="mt-1 text-sm font-medium text-slate-700">{value || 'Não informado'}</p>
    </div>
  );
}

export default function DadosPessoais({ role, user }) {
  const [perfil, setPerfil] = useState(user ?? {});
  const [turmas, setTurmas] = useState([]);
  const [carregando, setCarregando] = useState(role === 'professor');
  const [erro, setErro] = useState('');
  const [erroTurmas, setErroTurmas] = useState('');

  useEffect(() => {
    let ativo = true;
    setPerfil(user ?? {});
    setTurmas([]);
    setErro('');
    setErroTurmas('');

    if (role !== 'professor') {
      setCarregando(false);
      return () => { ativo = false; };
    }

    const professorId = String(user?.perfilId ?? '');
    if (!/^\d+$/.test(professorId)) {
      setCarregando(false);
      setErro('A sessão não contém um ID válido de professor.');
      return () => { ativo = false; };
    }

    setCarregando(true);
    buscarProfessor(professorId)
      .then((dados) => {
        if (ativo) setPerfil((sessao) => ({ ...sessao, ...dados }));
      })
      .catch((cause) => {
        if (ativo) setErro(messageFrom(cause));
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    listarTurmasProfessor(professorId)
      .then((vinculos) => {
        if (ativo) setTurmas(vinculos);
      })
      .catch((cause) => {
        if (ativo) setErroTurmas(messageFrom(cause));
      });

    return () => { ativo = false; };
  }, [role, user]);

  const nome = perfil.nome ?? perfil.nomeCompleto ?? user?.nome;
  const email = perfil.email ?? user?.email;
  const perfilLabel = PERFIS[role] ?? role;

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-extrabold text-slate-900">Dados pessoais</h2>
        <p className="mt-1 text-sm text-slate-500">{perfilLabel}</p>
      </div>

      {carregando && <p role="status" className="text-sm text-slate-500">Carregando dados do perfil...</p>}
      {erro && <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">{erro}</p>}

      <Card title="MEUS DADOS">
        {nome || email ? (
          <>
            <Campo label="Nome" value={nome} />
            <Campo label="E-mail" value={email} />
            {role === 'gestao' && <Campo label="Perfil" value={user?.perfil} />}
            {role === 'professor' && (
              <>
                <Campo label="CPF" value={perfil.cpf} />
                <Campo label="Telefone" value={perfil.telefone} />
              </>
            )}
          </>
        ) : (
          <EmptyState message="Os dados pessoais ainda não foram informados pela API." />
        )}
      </Card>

      {role === 'professor' && (
        <Card title="TURMAS VINCULADAS">
          {erroTurmas && <p role="alert" className="mb-3 text-sm text-rose-700">{erroTurmas}</p>}
          {turmas.length === 0
            ? <EmptyState message={erroTurmas ? 'Não foi possível consultar os vínculos.' : 'Nenhuma turma vinculada a este professor.'} />
            : (
              <ul className="divide-y divide-slate-100">
                {turmas.map((vinculo, index) => {
                  const turma = [vinculo.turma?.anoSerie, vinculo.turma?.nome].filter(Boolean).join(' · ');
                  const disciplina = vinculo.disciplina?.nome;
                  return (
                    <li key={`${vinculo.turma?.idTurma ?? index}-${vinculo.disciplina?.idDisciplina ?? index}`} className="py-3 text-sm text-slate-700">
                      {[turma, disciplina].filter(Boolean).join(' — ') || 'Vínculo sem descrição'}
                    </li>
                  );
                })}
              </ul>
            )}
        </Card>
      )}
    </div>
  );
}
