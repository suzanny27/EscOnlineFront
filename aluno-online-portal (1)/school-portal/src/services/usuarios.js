import { authManagementApi } from './api.js';

export async function cadastrarUsuario(payload) {
  const { data } = await authManagementApi.post('/auth/usuarios', payload);
  return data;
}
