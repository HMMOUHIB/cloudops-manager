import { type NextRequest, NextResponse } from 'next/server';
import { TOKEN_COOKIE } from '@/lib/session';

// Reads the email and role written in the JWT, to adapt the interface.
export async function GET(request: NextRequest) {
  const payload = request.cookies.get(TOKEN_COOKIE)?.value.split('.')[1];
  if (!payload) return NextResponse.json(null);
  const { email, role } = JSON.parse(Buffer.from(payload, 'base64url').toString());
  return NextResponse.json({ email, role });
}
