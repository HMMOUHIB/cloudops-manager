/**
 * CSRF defence in depth for the state-changing route handlers (the cookie is also SameSite=Lax).
 * Browsers always send Origin on a cross-site POST; a missing header means a non-browser client,
 * which carries no ambient cookie. An unparsable value such as "null" (sandboxed frame) is refused.
 */
export function isSameOrigin(headers: Headers): boolean {
  const site = headers.get('sec-fetch-site');
  if (site && site !== 'same-origin' && site !== 'none') return false;
  const origin = headers.get('origin');
  if (!origin) return true;
  return URL.canParse(origin) && new URL(origin).host === headers.get('host');
}
