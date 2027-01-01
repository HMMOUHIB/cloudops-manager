// Single place where the browser talks to the backend (through the same-origin /api/proxy gateway).
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public details: string[] = [],
  ) {
    super(message);
  }

  /** Short, user-facing explanation chosen by status code. */
  get friendly(): string {
    switch (this.status) {
      case 401:
        return 'Your session has expired. Please sign in again.';
      case 403:
        return 'Your role does not allow this action.';
      case 404:
        return 'This item no longer exists, or you do not have access to it.';
      case 409:
        return this.message;
      case 422:
        return this.details.length ? this.details.join(' · ') : this.message;
      case 429:
        return 'Too many requests. Wait a moment and try again.';
      case 502:
        return 'The API is unreachable. Check that the backend is running.';
      default:
        return this.status >= 500 ? 'Something went wrong on the server. Try again.' : this.message;
    }
  }
}

export type Query = Record<string, string | number | boolean | undefined | null>;

export function withQuery(path: string, query?: Query): string {
  if (!query) return path;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== '') params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? `${path}${path.includes('?') ? '&' : '?'}${qs}` : path;
}

export async function api<T = unknown>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api/proxy${path}`, {
      method: init.method ?? 'GET',
      headers: init.body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
      cache: 'no-store',
    });
  } catch {
    throw new ApiError(0, 'Network error: check your connection.');
  }
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && typeof window !== 'undefined' && window.location.pathname !== '/login') {
      window.location.assign(`/login?next=${encodeURIComponent(window.location.pathname)}`);
    }
    throw new ApiError(res.status, data.message ?? res.statusText, data.errors ?? []);
  }
  return data as T;
}

/** SWR fetcher: the key is the API path including its query string. */
export const fetcher = <T,>(path: string) => api<T>(path);

export const post = <T,>(path: string, body?: unknown) => api<T>(path, { method: 'POST', body: body ?? {} });
export const patch = <T,>(path: string, body: unknown) => api<T>(path, { method: 'PATCH', body });
export const del = (path: string) => api<void>(path, { method: 'DELETE' });
