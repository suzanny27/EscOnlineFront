import { loginApi } from './api.js';

const profileRoles = {
  ADMIN: 'gestao',
  GESTAO: 'gestao',
  ALUNO: 'aluno',
  PROFESSOR: 'professor',
  RESPONSAVEL: 'responsavel',
};

export async function login({ email, senha }) {
  const { data } = await loginApi.post('/auth/login', { email, senha });
  if (!data?.token) {
    throw new Error('A resposta do servidor não contém um token de acesso.');
  }

  const role = profileRoles[String(data.perfil || '').toUpperCase()];
  if (!role) {
    throw new Error('O perfil retornado pelo servidor não é reconhecido.');
  }

  globalThis.sessionStorage?.setItem('authToken', data.token);
  return { ...data, role };
}

export function logout() {
  globalThis.sessionStorage?.removeItem('authToken');
}
