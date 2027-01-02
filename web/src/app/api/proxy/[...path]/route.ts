import { type NextRequest, NextResponse } from 'next/server';
import { API_URL, TOKEN_COOKIE } from '@/lib/session';

async function forward(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  if (path.includes('..')) return NextResponse.json({ message: 'Invalid path' }, { status: 400 });

  const url = `${API_URL}/${path.map(encodeURIComponent).join('/')}${request.nextUrl.search}`;
  const body = request.method === 'GET' ? undefined : (await request.text()) || undefined;

  const answer = await fetch(url, {
    method: request.method,
    headers: {
      Authorization: `Bearer ${request.cookies.get(TOKEN_COOKIE)?.value}`,
      ...(body && { 'Content-Type': 'application/json' }),
    },
    body,
  }).catch(() => null);

  if (!answer) return NextResponse.json({ message: 'The API is unreachable' }, { status: 502 });
  if (answer.status === 204) return new NextResponse(null, { status: 204 });

  const response = NextResponse.json(await answer.json(), { status: answer.status });
  if (answer.status === 401) response.cookies.delete(TOKEN_COOKIE);
  return response;
}

export { forward as GET, forward as POST, forward as PUT, forward as PATCH, forward as DELETE };
