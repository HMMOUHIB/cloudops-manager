import { type NextRequest, NextResponse } from 'next/server';
import { TOKEN_COOKIE } from '@/lib/session';

// Quick check before a page is shown. The real check is done by the API guards.
export function proxy(request: NextRequest) {
  const isLogin = request.nextUrl.pathname === '/login';
  const hasToken = request.cookies.has(TOKEN_COOKIE);

  if (!hasToken && !isLogin) return NextResponse.redirect(new URL('/login', request.url));
  if (hasToken && isLogin) return NextResponse.redirect(new URL('/', request.url));
}

export const config = { matcher: ['/((?!api|_next|favicon.ico).*)'] };
