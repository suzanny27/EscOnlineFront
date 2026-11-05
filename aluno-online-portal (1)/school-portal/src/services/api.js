import axios from 'axios';

const DEFAULT_API_URL = 'https://aluno-online-1.onrender.com';

const configuredApiUrl = (
  import.meta.env?.VITE_API_URL || DEFAULT_API_URL
).trim().replace(/\/+$/, '');

const API_URL = configuredApiUrl.replace(/(?:\/api)+$/i, '');
const AUTH_API_URL = (
  import.meta.env?.VITE_AUTH_API_URL || 'http://localhost:8081'
).trim().replace(/\/+$/, '');

const api = axios.create({
  baseURL: `${API_URL}/api`,
  timeout: 15000,
});

export const loginApi = axios.create({
  baseURL: AUTH_API_URL,
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = globalThis.sessionStorage?.getItem('authToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;

    const messages = {
      401: 'Credenciais inválidas ou sessão expirada.',
      400: 'Verifique os dados informados.',
      403: 'Você não tem permissão para realizar esta ação.',
      404: 'O registro solicitado não foi encontrado.',
      409: 'CPF ou e-mail já cadastrado.',
      500: 'Erro interno do servidor.',
    };

    if (error.code === 'ECONNABORTED') {
      error.message = 'A API demorou para responder. Tente novamente.';
    } else if (!error.response) {
      error.message = 'Não foi possível conectar à API. Verifique a disponibilidade do backend e a configuração de CORS.';
    } else if (!error.response.data?.message && messages[status]) {
      error.message = messages[status];
    }

    return Promise.reject(error);
  },
);

export default api;