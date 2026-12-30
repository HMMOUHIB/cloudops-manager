import { type NextRequest, NextResponse } from 'next/server';
import { COOKIE_SECURE, TOKEN_COOKIE } from '@/lib/env';

/** Scripts only run with this request's nonce, so injected markup cannot execute. Inline styles stay allowed: charts need them. */
function contentSecurityPolicy(nonce: string) {
  const dev = process.env.NODE_ENV === 'development';
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    `connect-src 'self'${dev ? ' ws:' : ''}`,
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(COOKIE_SECURE ? ['upgrade-insecure-requests'] : []),
  ].join('; ');
}

// Runs before every page request: no cookie -> login. The API remains the real authority
// (an invalid or expired token is rejected there and the cookie is then cleared).
export function proxy(request: NextRequest) {
  const hasToken = request.cookies.has(TOKEN_COOKIE);
  const { pathname } = request.nextUrl;
  if (pathname === '/login' && hasToken) return NextResponse.redirect(new URL('/', request.url));
  if (pathname !== '/login' && !hasToken) {
    const url = new URL('/login', request.url);
    if (pathname !== '/') url.searchParams.set('next', pathname + request.nextUrl.search);
    return NextResponse.redirect(url);
  }

  const nonce = btoa(crypto.randomUUID());
  const csp = contentSecurityPolicy(nonce);
  // Next.js reads the nonce from the request header and puts it on every script it renders
  const headers = new Headers(request.headers);
  headers.set('x-nonce', nonce);
  headers.set('Content-Security-Policy', csp);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set('Content-Security-Policy', csp);
  return response;
}

export const config = {
  // pages only: API routes, static files and images are excluded
  matcher: ['/((?!api/|_next/|favicon.ico|.*\\..*).*)'],
};
