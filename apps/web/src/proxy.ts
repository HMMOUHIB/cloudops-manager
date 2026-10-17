import { type NextRequest, NextResponse } from 'next/server';
import { TOKEN_COOKIE } from '@/lib/env';

// Runs before every page request: no cookie -> login. The API remains the real authority
// (an invalid or expired token is rejected there and the cookie is then cleared).
export function proxy(request: NextRequest) {
  const hasToken = request.cookies.has(TOKEN_COOKIE);
  const { pathname } = request.nextUrl;
  if (pathname === '/login') {
    return hasToken ? NextResponse.redirect(new URL('/', request.url)) : NextResponse.next();
  }
  if (!hasToken) {
    const url = new URL('/login', request.url);
    if (pathname !== '/') url.searchParams.set('next', pathname + request.nextUrl.search);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  // pages only: API routes, static files and images are excluded
  matcher: ['/((?!api/|_next/|favicon.ico|.*\\..*).*)'],
};
