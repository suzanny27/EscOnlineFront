const SESSION_KEY = 'authSession';
const LEGACY_TOKEN_KEY = 'authToken';

function storageFailure(action, cause) {
  const error = new Error(`Não foi possível ${action} a sessão no navegador.`);
  error.cause = cause;
  return error;
}

export function readAuthSession() {
  let serialized;

  try {
    const storage = globalThis.localStorage;
    if (!storage) return null;
    serialized = storage.getItem(SESSION_KEY);
  } catch (cause) {
    throw storageFailure('ler', cause);
  }

  if (!serialized) return null;

  try {
    return JSON.parse(serialized);
  } catch (cause) {
    const error = new Error('A sessão salva está inválida. Faça login novamente.');
    error.cause = cause;
    throw error;
  }
}

export function saveAuthSession(session) {
  try {
    const storage = globalThis.localStorage;
    if (!storage) throw new Error('Armazenamento local indisponível.');
    storage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch (cause) {
    throw storageFailure('salvar', cause);
  }
}

export function clearAuthSession() {
  const failures = [];

  try {
    globalThis.localStorage?.removeItem(SESSION_KEY);
  } catch (cause) {
    failures.push(cause);
  }

  try {
    globalThis.sessionStorage?.removeItem(LEGACY_TOKEN_KEY);
  } catch (cause) {
    failures.push(cause);
  }

  if (failures.length > 0) {
    throw storageFailure('limpar', failures[0]);
  }
}
