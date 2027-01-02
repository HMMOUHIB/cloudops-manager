import { type NextRequest, NextResponse } from 'next/server';
import { API_URL, TOKEN_COOKIE } from '@/lib/session';

export async function POST(request: NextRequest) {
  const answer = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: await request.text(),
  }).catch(() => null);

  if (!answer) return NextResponse.json({ message: 'The API is unreachable' }, { status: 502 });
  const data = await answer.json();
  if (!answer.ok) return NextResponse.json(data, { status: answer.status });

  // httpOnly: scripts in the page cannot read the token.
  const response = NextResponse.json({ ok: true });
  response.cookies.set(TOKEN_COOKIE, data.accessToken, {
    httpOnly: true,
    sameSite: 'strict',
    secure: request.headers.get('x-forwarded-proto') === 'https',
    maxAge: 60 * 60,
  });
  return response;
}
