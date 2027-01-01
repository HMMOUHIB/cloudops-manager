import { type NextRequest, NextResponse } from 'next/server';
import { API_URL, TOKEN_COOKIE } from '@/lib/env';
import { isSameOrigin } from '@/lib/same-origin';

// Same-origin gateway to the NestJS API: attaches the JWT stored in the httpOnly cookie, so the token is
// never readable by page scripts, and lets the browser avoid CORS entirely.
const ALLOWED = new Set(['GET', 'POST', 'PATCH', 'DELETE']);

async function forward(request: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  if (!ALLOWED.has(request.method)) return NextResponse.json({ message: 'Method not allowed' }, { status: 405 });

  if (request.method !== 'GET' && !isSameOrigin(request.headers)) {
    return NextResponse.json({ message: 'Cross-origin request refused' }, { status: 403 });
  }

  const token = request.cookies.get(TOKEN_COOKIE)?.value;
  if (!token) return NextResponse.json({ statusCode: 401, message: 'Not authenticated' }, { status: 401 });

  const { path } = await ctx.params;
  // encodeURIComponent keeps dots: "%2e%2e" segments would climb out of /api on the backend host
  if (path.some((segment) => segment === '.' || segment === '..')) {
    return NextResponse.json({ statusCode: 400, message: 'Invalid path' }, { status: 400 });
  }
  const target = `${API_URL}/api/${path.map(encodeURIComponent).join('/')}${request.nextUrl.search}`;
  const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
  const contentType = request.headers.get('content-type');
  if (contentType) headers['Content-Type'] = contentType;
  const forwardedFor = request.headers.get('x-forwarded-for');
  if (forwardedFor) headers['X-Forwarded-For'] = forwardedFor;

  try {
    const upstream = await fetch(target, {
      method: request.method,
      headers,
      body: request.method === 'GET' ? undefined : await request.text(),
      signal: AbortSignal.timeout(15_000),
      cache: 'no-store',
    });
    const body = upstream.status === 204 ? null : await upstream.text();
    const response = new NextResponse(body, {
      status: upstream.status,
      headers: { 'Content-Type': upstream.headers.get('content-type') ?? 'application/json' },
    });
    const retryAfter = upstream.headers.get('retry-after');
    if (retryAfter) response.headers.set('Retry-After', retryAfter);
    // an expired / revoked token: drop the cookie so the middleware sends the user to the login page
    if (upstream.status === 401) response.cookies.delete(TOKEN_COOKIE);
    return response;
  } catch {
    return NextResponse.json({ statusCode: 502, message: 'The API is unreachable' }, { status: 502 });
  }
}

export { forward as GET, forward as POST, forward as PATCH, forward as DELETE };
