import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Unconditionally allow public routes, static assets, APIs, login & register
  if (
    pathname === '/' || // landing for visitors; HomeGate shows the advisor when signed in
    pathname.startsWith('/api') ||
    pathname.startsWith('/login') ||
    pathname.startsWith('/privacy') ||
    // Public discovery flow: anyone can browse real schemes and run the eligibility check
    pathname === '/schemes' ||
    pathname.startsWith('/schemes/') ||
    pathname === '/check' ||
    pathname === '/results' ||
    pathname === '/support' ||
    pathname.startsWith('/delete-account') ||
    pathname.startsWith('/_next') ||
    pathname.startsWith('/favicon.ico') ||
    pathname.startsWith('/icon.png') ||
    pathname.startsWith('/public')
  ) {
    return NextResponse.next();
  }

  // Check citizen authentication cookie
  const citizenToken = request.cookies.get('scheme_citizen_jwt')?.value;

  if (!citizenToken) {
    const loginUrl = new URL('/login', request.url);
    if (pathname !== '/') {
      loginUrl.searchParams.set('from', pathname);
    }
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
