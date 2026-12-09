import { loginApi } from './api.js';
import { clearAuthSession, readAuthSession, saveAuthSession } from './authSession.js';

const profileRoles = {
  ADMIN: 'gestao',
  GESTAO: 'gestao',
  DIRETOR: 'gestao',
  SECRETARIO: 'gestao',
  COORDENADOR: 'gestao',
  ALUNO: 'aluno',
  PROFESSOR: 'professor',
  RESPONSAVEL: 'responsavel',
};

const roleLabels = {
  aluno: 'Aluno',
  professor: 'Professor',
  responsavel: 'Responsável',
  gestao: 'Gestão escolar',
};

export function getRoleForProfile(profile) {
  return profileRoles[String(profile ?? '').trim().toUpperCase()] ?? null;
}

export async function login({ email, senha, expectedRole }) {
  const { data } = await loginApi.post('/auth/login', { email, senha });
  if (!data?.token) {
    throw new Error('A resposta do servidor não contém um token de acesso.');
  }

  const perfil = String(data.perfil ?? '').trim().toUpperCase();
  const role = getRoleForProfile(perfil);
  if (!role) {
    throw new Error('O perfil retornado pelo servidor não é reconhecido.');
  }
  if (expectedRole && role !== expectedRole) {
    throw new Error(`Esta conta pertence ao perfil ${roleLabels[role]}. Selecione esse perfil para entrar.`);
  }

  const user = {
    token: data.token,
    tipo: data.tipo ?? null,
    id: data.id ?? null,
    nome: data.nome ?? '',
    email: data.email ?? email,
    perfil,
    role,
  };

  if (data.perfilId !== undefined && data.perfilId !== null && data.perfilId !== '') {
    user.perfilId = data.perfilId;
  }

  saveAuthSession(user);
  return user;
}

export function logout() {
  clearAuthSession();
}

export function getSession() {
  const session = readAuthSession();
  if (!session) return null;

  const role = getRoleForProfile(session.perfil);
  if (!session.token || !role) {
    clearAuthSession();
    throw new Error(
      role
        ? 'A sessão salva está inválida. Faça login novamente.'
        : 'O perfil retornado pelo servidor não é reconhecido.',
    );
  }

  return { ...session, role };
}

export function getMatricula() {
  const session = getSession();
  const perfilId = session?.role === 'aluno' ? session.perfilId : null;
  const configuredMatricula = import.meta.env?.VITE_TEST_MATRICULA
    ?? globalThis.process?.env?.VITE_TEST_MATRICULA;

  return String(perfilId ?? configuredMatricula ?? '').trim();
}
