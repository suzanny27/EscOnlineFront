import axios from 'axios';

const configuredApiUrl = (
  import.meta.env?.VITE_API_URL || 'https://aluno-online-1.onrender.com'
).trim().replace(/(?:\/api)+\/?$/i, '').replace(/\/+$/, '');

const api = axios.create({
  baseURL: configuredApiUrl,
  timeout: 150000,
});

export const loginApi = axios.create({
  baseURL: configuredApiUrl,
  timeout: 150000,
});

function prefixApiPath(config) {
  const requestUrl = config.url;
  if (
    requestUrl
    && !/^https?:\/\//i.test(requestUrl)
    && !/^\/api(?:\/|$)/i.test(requestUrl)
  ) {
    config.url = `/api/${requestUrl.replace(/^\/+/, '')}`;
  }

  return config;
}

api.interceptors.request.use((config) => {
  prefixApiPath(config);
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
      401: 'Sua sessão expirou ou não está autenticada. Faça login novamente.',
      400: 'Verifique os dados informados.',
      403: 'Seu perfil não tem permissão para realizar esta ação.',
      404: 'O registro solicitado não foi encontrado.',
      409: 'CPF ou e-mail já cadastrado.',
      500: 'Erro interno do servidor.',
    };

    if (error.code === 'ECONNABORTED') {
      error.message = 'A API demorou para responder. Tente novamente.';
    } else if (!error.response) {
      error.message =
        'Não foi possível conectar à API. Verifique a disponibilidade do backend e a configuração de CORS.';
    } else if (!error.response.data?.message && messages[status]) {
      error.message = messages[status];
    }

    return Promise.reject(error);
  },
);

export default api;