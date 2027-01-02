import { type NextRequest, NextResponse } from 'next/server';
import { TOKEN_COOKIE } from '@/lib/session';

const PUBLIC = ['/login', '/signup', '/welcome'];

// Quick check before a page is shown. The real check is done by the API guards.
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isPublic = PUBLIC.includes(pathname);

  if (request.cookies.has(TOKEN_COOKIE)) {
    return isPublic ? NextResponse.redirect(new URL('/', request.url)) : undefined;
  }
  // "/" is the dashboard for a member and the landing page for a visitor.
  if (pathname === '/') return NextResponse.rewrite(new URL('/welcome', request.url));
  if (!isPublic) return NextResponse.redirect(new URL('/login', request.url));
}

export const config = { matcher: ['/((?!api|_next|.*\\..*).*)'] };
