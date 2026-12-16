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

export function getRoleForProfile(profile) {
  return profileRoles[String(profile ?? '').trim().toUpperCase()] ?? null;
}

function createSafeLoginError(cause) {
  const status = cause.response?.status;
  const message = status === 401
    ? 'E-mail ou senha inválidos.'
    : status >= 500
      ? 'Ocorreu um problema no servidor. Tente novamente mais tarde.'
      : cause.code === 'ETIMEDOUT'
        ? 'O servidor demorou para responder. Tente novamente.'
        : cause.code === 'ENETWORK'
          ? 'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.'
          : 'Não foi possível entrar. Verifique os dados e tente novamente.';
  const error = new Error(message);
  if (cause.response?.status) error.response = { status: cause.response.status };
  return error;
}

export async function login({ email, senha, comoResponsavel = false }) {
  let data;
  try {
    const credentials = comoResponsavel ? { email, senha, comoResponsavel: true } : { email, senha };
    const response = await loginApi.post('/auth/login', credentials);
    data = response.data;
  } catch (cause) {
    throw createSafeLoginError(cause);
  }

  if (!data?.token) {
    throw new Error('A resposta do servidor não contém um token de acesso.');
  }

  const perfil = String(data.perfil ?? '').trim().toUpperCase();
  const role = getRoleForProfile(perfil);
  if (!role) {
    throw new Error('O perfil retornado pelo servidor não é reconhecido.');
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
  if (data.alunoMatricula !== undefined && data.alunoMatricula !== null && data.alunoMatricula !== '') {
    user.alunoMatricula = data.alunoMatricula;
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
  if (session?.role === 'responsavel') {
    return String(session.alunoMatricula ?? '').trim();
  }
  const perfilId = session?.role === 'aluno' ? session.perfilId : null;
  const configuredMatricula = import.meta.env?.VITE_TEST_MATRICULA
    ?? globalThis.process?.env?.VITE_TEST_MATRICULA;

  return String(perfilId ?? configuredMatricula ?? '').trim();
}
