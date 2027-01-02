// The browser only talks to /api/proxy, which adds the JWT kept in the httpOnly cookie.
export async function send<T>(method: string, path: string, body?: unknown): Promise<T> {
  const response = await fetch(`/api/proxy/${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (response.status === 401) window.location.assign('/login');
  if (response.status === 204) return undefined as T;

  const data = await response.json();
  if (!response.ok) {
    // NestJS sends one message, or a list when the DTO validation fails.
    throw new Error(Array.isArray(data.message) ? data.message.join(', ') : data.message);
  }
  return data;
}

export const fetcher = <T>(path: string) => send<T>('GET', path);
