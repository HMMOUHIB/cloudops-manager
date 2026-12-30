import { type NextRequest, NextResponse } from 'next/server';
import { API_URL, COOKIE_SECURE, TOKEN_COOKIE } from './env';
import { isSameOrigin } from './same-origin';

/** Forwards credentials to the API and keeps the returned JWT in an httpOnly cookie: page scripts never see it. */
export async function openSession(request: NextRequest, endpoint: 'login' | 'register') {
  if (!isSameOrigin(request.headers)) {
    return NextResponse.json({ message: 'Cross-origin request refused' }, { status: 403 });
  }
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const forwardedFor = request.headers.get('x-forwarded-for');
  if (forwardedFor) headers['X-Forwarded-For'] = forwardedFor;

  let upstream: Response;
  try {
    upstream = await fetch(`${API_URL}/api/auth/${endpoint}`, {
      method: 'POST',
      headers,
      body: await request.text(),
      signal: AbortSignal.timeout(15_000),
      cache: 'no-store',
    });
  } catch {
    return NextResponse.json({ statusCode: 502, message: 'The API is unreachable' }, { status: 502 });
  }
  const data = await upstream.json().catch(() => ({ message: 'Unexpected API response' }));
  if (!upstream.ok) {
    const response = NextResponse.json(data, { status: upstream.status });
    const retryAfter = upstream.headers.get('retry-after');
    if (retryAfter) response.headers.set('Retry-After', retryAfter);
    return response;
  }
  const response = NextResponse.json({ user: data.user });
  response.cookies.set(TOKEN_COOKIE, data.accessToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: COOKIE_SECURE,
    path: '/',
    maxAge: data.expiresIn,
  });
  return response;
}
