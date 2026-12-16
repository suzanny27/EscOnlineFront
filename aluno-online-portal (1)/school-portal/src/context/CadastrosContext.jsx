import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  cadastrarDisciplina,
  cadastrarVinculoAlunoResponsavel,
  cadastrarVinculoProfessor,
  listarDisciplinas,
  listarVinculosAlunoResponsavel,
  listarVinculosProfessor,
} from '../services/schoolApi';
import { cadastrarAluno, excluirAluno, listarAlunos } from '../services/alunos.js';
import { cadastrarUsuario } from '../services/usuarios.js';
import {
  cadastrarCoordenador,
  cadastrarDiretor,
  cadastrarProfessor,
  cadastrarResponsavel,
  cadastrarSecretario,
  excluirCoordenador,
  excluirDiretor,
  excluirProfessor,
  excluirResponsavel,
  excluirSecretario,
  listarCoordenadores,
  listarDiretores,
  listarProfessores,
  listarResponsaveis,
  listarSecretarios,
} from '../services/cadastros.js';
import { listarTurmas } from '../services/turmas.js';

const CadastrosContext = createContext(null);

export function CadastrosProvider({ children }) {
  const [alunos, setAlunos] = useState([]);
  const [professores, setProfessores] = useState([]);
  const [responsaveis, setResponsaveis] = useState([]);
  const [funcionarios, setFuncionarios] = useState([]);
  const [turmas, setTurmas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    setAlunos([]);
    setProfessores([]);
    setResponsaveis([]);
    setFuncionarios([]);
    setTurmas([]);

    try {
      const [
        alunosApi,
        turmasApi,
        professoresApi,
        responsaveisApi,
        vinculosApi,
        aulasApi,
        coordenadoresApi,
        diretoresApi,
        secretariosApi,
      ] = await Promise.all([
        listarAlunos(),
        listarTurmas(),
        listarProfessores(),
        listarResponsaveis(),
        listarVinculosAlunoResponsavel(),
        listarVinculosProfessor(),
        listarCoordenadores(),
        listarDiretores(),
        listarSecretarios(),
      ]);

      setTurmas(turmasApi);
      setAlunos(alunosApi.map((aluno) => ({
        ...aluno,
        id: `A-${aluno.matricula}`,
        matricula: String(aluno.matricula),
        nomeCompleto: aluno.nome,
        turmaId: aluno.turma?.idTurma,
        ano: aluno.turma?.anoSerie ?? '',
      })));
      setProfessores(professoresApi.map((professor) => {
        const turmasDoProfessor = aulasApi
          .filter((vinculo) => vinculo.professor?.idProfessor === professor.idProfessor)
          .map((vinculo) => vinculo.turma)
          .filter(Boolean);
        return {
          ...professor,
          id: `P-${professor.idProfessor}`,
          matricula: String(professor.idProfessor),
          nomeCompleto: professor.nome,
          turmas: turmasDoProfessor,
          turmasIds: turmasDoProfessor.map((turma) => String(turma.idTurma)),
          disciplinas: aulasApi
            .filter((vinculo) => vinculo.professor?.idProfessor === professor.idProfessor)
            .map((vinculo) => vinculo.disciplina?.nome)
            .filter(Boolean)
            .join(', '),
        };
      }));
      setResponsaveis(responsaveisApi.map((responsavel) => {
        const vinculo = vinculosApi.find((item) => item.responsavel?.idResponsavel === responsavel.idResponsavel);
        return {
          ...responsavel,
          id: `R-${responsavel.idResponsavel}`,
          matricula: String(responsavel.idResponsavel),
          nomeCompleto: responsavel.nome,
          parentesco: vinculo?.parentesco ?? '',
          alunoVinculado: vinculo?.aluno?.nome ?? '',
        };
      }));
      setFuncionarios([
        ...coordenadoresApi.map((item) => ({ ...item, backendId: item.id, id: `C-${item.id}`, matricula: String(item.id), nomeCompleto: item.nome, cargo: 'Coordenador(a)' })),
        ...diretoresApi.map((item) => ({ ...item, backendId: item.id, id: `D-${item.id}`, matricula: String(item.id), nomeCompleto: item.nome, cargo: 'Diretor(a)' })),
        ...secretariosApi.map((item) => ({ ...item, backendId: item.id, id: `S-${item.id}`, matricula: String(item.id), nomeCompleto: item.nome, cargo: 'Secretário(a) escolar' })),
      ]);
    } catch (cause) {
      setAlunos([]);
      setProfessores([]);
      setResponsaveis([]);
      setFuncionarios([]);
      setTurmas([]);
      setError(cause.response?.data?.message || cause.message || 'Não foi possível carregar os cadastros do backend.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const addAluno = useCallback(async (dados) => {
    const email = dados.email.trim().toLowerCase();
    const salvo = await cadastrarAluno({
      nome: dados.nomeCompleto.trim(),
      cpf: dados.cpf.replace(/\D/g, ''),
      email,
      dataNascimento: dados.dataNascimento,
      turma: { idTurma: Number(dados.turmaId) },
    });

    try {
      const nomeResponsavel = dados.responsavelPrincipal.trim();
      const existente = responsaveis.find((item) => item.nomeCompleto.toLowerCase() === nomeResponsavel.toLowerCase());
      const responsavel = existente ?? await cadastrarResponsavel({
        nome: nomeResponsavel,
        email: dados.emailResponsavel || null,
        telefone: dados.telefoneResponsavel || null,
      });
      await cadastrarVinculoAlunoResponsavel({
        parentesco: dados.parentesco,
        aluno: { matricula: Number(salvo.matricula) },
        responsavel: { idResponsavel: responsavel.idResponsavel },
      });
      await refresh();
    } catch (erro) {
      await refresh();
      throw new Error(`Aluno cadastrado, mas o vínculo do responsável falhou: ${erro.response?.data?.message || erro.message}`);
    }

    const perfilId = Number(salvo.matricula);
    if (!Number.isSafeInteger(perfilId) || perfilId <= 0) {
      await refresh();
      throw new Error('Aluno cadastrado, mas o backend não retornou uma matrícula válida para criar a conta de acesso.');
    }

    const accountPayload = {
      nome: dados.nomeCompleto.trim(),
      email,
      senha: dados.senha,
      perfil: 'ALUNO',
      perfilId,
    };

    try {
      await cadastrarUsuario(accountPayload);
    } catch (cause) {
      await refresh();
      const error = new Error(
        `Aluno cadastrado com matrícula ${perfilId}, mas a conta de acesso não foi criada: ${cause.response?.data?.message || cause.message}. Tente criar somente a conta novamente.`,
      );
      error.retryAccount = async () => {
        await cadastrarUsuario(accountPayload);
        await refresh();
      };
      throw error;
    }

    await refresh();
    return salvo;
  }, [responsaveis, refresh]);

  const addProfessor = useCallback(async (dados) => {
    const idsTurma = dados.turmasIds.map(Number).filter(Number.isInteger);
    if (idsTurma.length === 0) throw new Error('Selecione ao menos uma turma cadastrada no backend.');

    const salvo = await cadastrarProfessor({
      nome: dados.nomeCompleto.trim(),
      cpf: dados.cpf.replace(/\D/g, ''),
      email: dados.email.trim().toLowerCase(),
      senha: dados.senha,
      telefone: dados.telefone || null,
    });
    try {
      const disciplinasExistentes = await listarDisciplinas();
      const nomesDisciplinas = [...new Set(dados.disciplinas.split(',').map((nome) => nome.trim()).filter(Boolean))];
      const disciplinas = [];
      for (const nome of nomesDisciplinas) {
        const existente = disciplinasExistentes.find((item) => item.nome.toLowerCase() === nome.toLowerCase());
        disciplinas.push(existente ?? await cadastrarDisciplina({ nome }));
      }
      await Promise.all(idsTurma.flatMap((idTurma) => disciplinas.map((disciplina) =>
        cadastrarVinculoProfessor({
          professor: { idProfessor: salvo.idProfessor },
          turma: { idTurma },
          disciplina: { idDisciplina: disciplina.idDisciplina },
        })
      )));
    } catch (erro) {
      await refresh();
      const error = new Error('Professor cadastrado, mas não foi possível salvar os vínculos.');
      error.profileSaved = true;
      throw error;
    }

    await refresh();
    return salvo;
  }, [refresh]);

  const addResponsavel = useCallback(async (dados) => {
    const aluno = alunos.find((item) => item.nomeCompleto.toLowerCase() === dados.alunoVinculado.trim().toLowerCase());
    if (!aluno) throw new Error('Selecione um aluno existente para criar o vínculo.');

    const salvo = await cadastrarResponsavel({
      nome: dados.nomeCompleto.trim(),
      cpf: dados.cpf.replace(/\D/g, '') || null,
      email: dados.email.trim().toLowerCase(),
      senha: dados.senha,
      telefone: dados.telefone || null,
    });
    try {
      await cadastrarVinculoAlunoResponsavel({
        parentesco: dados.parentesco,
        aluno: { matricula: Number(aluno.matricula) },
        responsavel: { idResponsavel: salvo.idResponsavel },
      });
    } catch (erro) {
      await refresh();
      const error = new Error(`Responsável cadastrado, mas o vínculo com o aluno falhou: ${erro.response?.data?.message || erro.message}`);
      error.profileSaved = true;
      throw error;
    }
    await refresh();
    return salvo;
  }, [alunos, refresh]);

  const addFuncionario = useCallback(async (dados) => {
    const payload = {
      nome: dados.nomeCompleto.trim(),
      email: dados.email || null,
      telefone: dados.telefone || null,
    };
    const cargo = dados.cargo.toLowerCase();
    const [recurso, salvo] = cargo === 'diretor(a)' || cargo === 'diretor'
      ? ['Diretor(a)', await cadastrarDiretor(payload)]
      : cargo.includes('coordenador')
        ? ['Coordenador(a)', await cadastrarCoordenador(payload)]
        : cargo.includes('secretário') || cargo.includes('secretario')
          ? ['Secretário(a) escolar', await cadastrarSecretario(payload)]
          : [null, null];
    if (!salvo) throw new Error('Esse cargo ainda não possui cadastro no backend.');
    await refresh();
    return salvo;
  }, [refresh]);

  const removeCadastro = useCallback(async (tipo, registro) => {
    const id = registro.matricula;
    if (tipo === 'alunos') await excluirAluno(id);
    else if (tipo === 'professores') await excluirProfessor(registro.idProfessor);
    else if (tipo === 'responsaveis') await excluirResponsavel(registro.idResponsavel);
    else if (registro.cargo === 'Diretor(a)') await excluirDiretor(registro.backendId);
    else if (registro.cargo === 'Coordenador(a)') await excluirCoordenador(registro.backendId);
    else if (registro.cargo === 'Secretário(a) escolar') await excluirSecretario(registro.backendId);
    else throw new Error('Tipo de cadastro não disponível para exclusão.');
    await refresh();
  }, [refresh]);

  const value = useMemo(
    () => ({ alunos, professores, responsaveis, funcionarios, turmas, loading, error, refresh, addAluno, addProfessor, addResponsavel, addFuncionario, removeCadastro }),
    [alunos, professores, responsaveis, funcionarios, turmas, loading, error, refresh, addAluno, addProfessor, addResponsavel, addFuncionario, removeCadastro]
  );

  return <CadastrosContext.Provider value={value}>{children}</CadastrosContext.Provider>;
}

export function useCadastros() {
  const ctx = useContext(CadastrosContext);
  if (!ctx) throw new Error('useCadastros deve ser usado dentro de <CadastrosProvider>');
  return ctx;
}

export function resumoAluno(a) {
  const nome = a.nomeCompleto || a.nome || '';
  return {
    id: nome.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase(),
    name: nome,
    code: String(a.matricula ?? '—'),
    etapa: a.turma?.anoSerie ?? '—',
    turma: a.turma?.nome ?? '—',
    status: a.status,
  };
}

export function resumoProfessor(p) {
  const nome = p.nomeCompleto || p.nome || '';
  const turmasNomes = p.turmas?.map((turma) => turma.nome).filter(Boolean)
    ?? [];
  return {
    id: nome.split(' ').map((s) => s[0]).slice(0, 2).join('').toUpperCase(),
    name: nome,
    code: p.matricula,
    etapa: p.areaAtuacao || '—',
    turma: turmasNomes.length ? `${turmasNomes.length} turma(s)` : '—',
    status: p.status,
  };
}

export function resumoResponsavel(r) {
  const nome = r.nomeCompleto || r.nome || '';
  return {
    id: nome.split(' ').map((s) => s[0]).slice(0, 2).join('').toUpperCase(),
    name: nome,
    code: r.matricula,
    etapa: r.parentesco || '—',
    turma: r.alunoVinculado || '—',
    status: r.status,
  };
}

export function resumoFuncionario(f) {
  const nome = f.nomeCompleto || f.nome || '';
  return {
    id: nome.split(' ').map((s) => s[0]).slice(0, 2).join('').toUpperCase(),
    name: nome,
    code: f.matricula,
    etapa: f.cargo || '—',
    turma: '—',
    status: f.status,
  };
}
