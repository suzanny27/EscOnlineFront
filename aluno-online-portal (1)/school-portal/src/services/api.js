import { clearAuthSession, readAuthSession } from './authSession.js';

const API_PREFIX = '/api';
const DEFAULT_API_URL = 'https://aluno-online-1.onrender.com';
const LOGIN_TIMEOUT_MS = 90_000;

function getBaseUrl() {
  const configuredUrl = import.meta.env?.VITE_API_URL
    ?? globalThis.process?.env?.VITE_API_URL
    ?? '';

  return String(configuredUrl)
    .trim()
    .replace(/(?:\/api)+\/?$/i, '')
    .replace(/\/+$/, '');
}

function buildPath(path, prefixApi) {
  if (/^https?:\/\//i.test(path)) return path;

  const normalizedPath = `/${String(path).replace(/^\/+/, '')}`;
  if (!prefixApi || normalizedPath === API_PREFIX || normalizedPath.startsWith(`${API_PREFIX}/`)) {
    return normalizedPath;
  }

  return `${API_PREFIX}${normalizedPath}`;
}

function appendParams(url, params) {
  if (!params) return url;

  const query = params instanceof URLSearchParams
    ? new URLSearchParams(params)
    : new URLSearchParams(
      Object.entries(params)
        .filter(([, value]) => value !== undefined && value !== null)
        .flatMap(([key, value]) => Array.isArray(value)
          ? value.map((item) => [key, String(item)])
          : [[key, String(value)]]),
    );

  const serialized = query.toString();
  if (!serialized) return url;

  return `${url}${url.includes('?') ? '&' : '?'}${serialized}`;
}

async function parseResponse(response) {
  const text = await response.text();
  if (!text) return null;

  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function errorMessage(status, data) {
  if (status === 403) return 'Sem permissão para acessar este recurso';
  if (data && typeof data === 'object' && data.message) return data.message;

  const messages = {
    400: 'Verifique os dados informados.',
    401: 'Sua sessão expirou ou não está autenticada. Faça login novamente.',
    404: 'O registro solicitado não foi encontrado.',
    409: 'CPF ou e-mail já cadastrado.',
    500: 'Erro interno do servidor.',
  };

  const text = typeof data === 'string' ? data.trim() : '';
  if (messages[status] && (!text || /^(bad request|unauthorized|forbidden|not found|conflict|internal server error)$/i.test(text))) {
    return messages[status];
  }
  if (text) return text;

  return messages[status] || `A API respondeu com o status ${status}.`;
}

async function execute(
  path,
  options = {},
  { prefixApi = true, includeAuthorization = true, timeoutMs: clientTimeoutMs = 0 } = {},
) {
  const requestPath = buildPath(path, prefixApi);
  const baseUrl = getBaseUrl() || DEFAULT_API_URL;
  const url = appendParams(
    /^https?:\/\//i.test(requestPath) ? requestPath : `${baseUrl}${requestPath}`,
    options.params,
  );
  const headers = new Headers(options.headers || {});
  headers.set('Accept', 'application/json, text/plain;q=0.9, */*;q=0.8');

  if (includeAuthorization) {
    const token = readAuthSession()?.token;
    if (token) headers.set('Authorization', `Bearer ${token}`);
  }

  let body = options.body;
  if (body !== undefined && body !== null && typeof body === 'object'
    && !(typeof FormData !== 'undefined' && body instanceof FormData)
    && !(typeof Blob !== 'undefined' && body instanceof Blob)
    && !(body instanceof URLSearchParams)) {
    headers.set('Content-Type', 'application/json');
    body = JSON.stringify(body);
  }

  const timeoutMs = Number.isFinite(options.timeoutMs) && options.timeoutMs > 0
    ? options.timeoutMs
    : clientTimeoutMs;
  const controller = new AbortController();
  const timeoutId = timeoutMs > 0
    ? setTimeout(() => controller.abort(), timeoutMs)
    : null;
  let response;
  let data;
  try {
    response = await fetch(url, {
      method: options.method || 'GET',
      headers,
      body: body ?? undefined,
      signal: timeoutMs > 0 ? controller.signal : undefined,
    });
    data = await parseResponse(response);
  } catch (cause) {
    const error = new Error(controller.signal.aborted
      ? 'O servidor demorou para responder. Verifique a conexão e tente novamente.'
      : 'Não foi possível conectar à API. Verifique a disponibilidade do backend e a configuração de CORS.');
    error.cause = cause;
    error.code = controller.signal.aborted ? 'ETIMEDOUT' : 'ENETWORK';
    throw error;
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }

  const result = {
    data,
    status: response.status,
    headers: response.headers,
  };

  if (!response.ok) {
    const errorResult = response.status === 403
      ? {
        ...result,
        data: {
          ...(data && typeof data === 'object' && !Array.isArray(data) ? data : {}),
          message: errorMessage(response.status, data),
        },
      }
      : result;

    if (response.status === 401 && includeAuthorization) {
      let cleanupError;
      try {
        clearAuthSession();
      } catch (cause) {
        cleanupError = cause;
      }

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('auth:expired'));
      }

      const error = new Error(errorMessage(response.status, data));
      error.response = errorResult;
      if (cleanupError) error.message = `${error.message} ${cleanupError.message}`;
      throw error;
    }

    const error = new Error(errorMessage(response.status, data));
    error.response = errorResult;
    throw error;
  }

  return result;
}

function createClient(options) {
  return {
    get(path, config = {}) {
      return execute(path, { ...config, method: 'GET' }, options);
    },
    post(path, body, config = {}) {
      return execute(path, { ...config, body, method: 'POST' }, options);
    },
    put(path, body, config = {}) {
      return execute(path, { ...config, body, method: 'PUT' }, options);
    },
    delete(path, config = {}) {
      return execute(path, { ...config, method: 'DELETE' }, options);
    },
  };
}

const api = createClient({ prefixApi: true, includeAuthorization: true });

export const loginApi = createClient({ prefixApi: false, includeAuthorization: false, timeoutMs: LOGIN_TIMEOUT_MS });
export const authManagementApi = createClient({ prefixApi: false, includeAuthorization: true });

export async function listAllPages(path, { size = 100 } = {}) {
  const firstPage = await api.get(path, { params: { page: 0, size } });
  if (Array.isArray(firstPage.data)) return firstPage.data;
  if (!Array.isArray(firstPage.data?.content)) {
    throw new Error('A API retornou um formato inesperado para uma lista.');
  }

  const totalPages = Number(firstPage.data.totalPages ?? 1);
  if (!Number.isInteger(totalPages) || totalPages < 0) {
    throw new Error('A API retornou uma paginação inválida.');
  }
  if (totalPages === 0) {
    if (firstPage.data.content.length === 0) return [];
    throw new Error('A API retornou uma paginação inválida.');
  }

  const items = [...firstPage.data.content];
  for (let page = 1; page < totalPages; page += 1) {
    const response = await api.get(path, { params: { page, size } });
    if (!Array.isArray(response.data?.content)) {
      throw new Error('A API retornou um formato inesperado para uma lista.');
    }
    items.push(...response.data.content);
  }

  return items;
}

export default api;
