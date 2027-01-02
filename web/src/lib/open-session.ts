import { type NextRequest, NextResponse } from 'next/server';
import { API_URL, TOKEN_COOKIE } from './session';

// Signs in or signs up on the API, then keeps the JWT in an httpOnly cookie that page scripts cannot read.
export async function openSession(request: NextRequest, action: 'login' | 'register') {
  const answer = await fetch(`${API_URL}/auth/${action}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: await request.text(),
  }).catch(() => null);

  if (!answer) return NextResponse.json({ message: 'The API is unreachable' }, { status: 502 });
  const data = await answer.json();
  if (!answer.ok) return NextResponse.json(data, { status: answer.status });

  const response = NextResponse.json({ ok: true });
  response.cookies.set(TOKEN_COOKIE, data.accessToken, {
    httpOnly: true,
    sameSite: 'strict',
    secure: request.headers.get('x-forwarded-proto') === 'https',
    maxAge: 60 * 60,
  });
  return response;
}
