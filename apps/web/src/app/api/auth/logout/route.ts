import { type NextRequest, NextResponse } from 'next/server';
import { API_URL, TOKEN_COOKIE } from '@/lib/env';
import { isSameOrigin } from '@/lib/same-origin';

export async function POST(request: NextRequest) {
  // without this check another site could sign the user out everywhere
  if (!isSameOrigin(request.headers)) {
    return NextResponse.json({ message: 'Cross-origin request refused' }, { status: 403 });
  }
  const token = request.cookies.get(TOKEN_COOKIE)?.value;
  if (token) {
    // revokes the token server-side too (tokenVersion bump); a failure must not block the local logout
    await fetch(`${API_URL}/api/auth/logout`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(5_000),
    }).catch(() => undefined);
  }
  const response = new NextResponse(null, { status: 204 });
  response.cookies.delete(TOKEN_COOKIE);
  return response;
}
