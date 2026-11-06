// Client HTTP de l'interface.
// Le jeton d'accès reste en mémoire (variable du module), jamais dans localStorage : un script
// injecté ne peut pas le lire durablement. À son expiration, une requête 401 déclenche un
// renouvellement silencieux grâce au cookie httpOnly, puis la requête est rejouée une fois.

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public code?: string,
    public details?: { champ: string; message: string }[],
  ) {
    super(message);
  }
}

let accessToken: string | null = null;
let refreshing: Promise<boolean> | null = null;
let onSessionLost: (() => void) | null = null;

export const setAccessToken = (token: string | null) => {
  accessToken = token;
};
export const setSessionLostHandler = (fn: () => void) => {
  onSessionLost = fn;
};

async function refreshSession(): Promise<boolean> {
  // Plusieurs requêtes peuvent expirer en même temps : un seul renouvellement à la fois
  refreshing ??= fetch('/api/auth/refresh', { method: 'POST', credentials: 'same-origin' })
    .then(async (res) => {
      if (!res.ok) return false;
      accessToken = (await res.json()).accessToken;
      return true;
    })
    .catch(() => false)
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

export async function api<T = any>(path: string, options: { method?: string; body?: unknown; auth?: boolean } = {}, retried = false): Promise<T> {
  const { method = 'GET', body, auth = true } = options;
  const res = await fetch(`/api${path}`, {
    method,
    credentials: 'same-origin',
    headers: {
      ...(body !== undefined && { 'Content-Type': 'application/json' }),
      ...(auth && accessToken && { Authorization: `Bearer ${accessToken}` }),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (res.status === 401 && auth && !retried) {
    if (await refreshSession()) return api<T>(path, options, true);
    onSessionLost?.();
  }
  if (res.status === 204) return undefined as T;

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const firstDetail = data.details?.[0]?.message;
    throw new ApiError(res.status, firstDetail ?? data.error ?? 'Erreur réseau', data.code, data.details);
  }
  return data as T;
}

export const errorMessage = (e: unknown) => (e instanceof Error ? e.message : 'Une erreur est survenue');
