import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// NextAuth v5: plain name on HTTP, __Secure- prefix on HTTPS
const AUTH_COOKIE = "authjs.session-token";
const AUTH_COOKIE_SECURE = "__Secure-authjs.session-token";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token =
    request.cookies.get(AUTH_COOKIE_SECURE) ??
    request.cookies.get(AUTH_COOKIE);

  // Protected routes — require auth
  if (
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/user") ||
    pathname.startsWith("/billing") ||
    pathname.startsWith("/history")
  ) {
    if (!token) {
      return NextResponse.redirect(
        new URL(`/login?callbackUrl=${pathname}`, request.url)
      );
    }
  }

  // Auth pages — redirect logged-in users away
  if (pathname === "/login" || pathname === "/signup") {
    if (token) {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
  }

  // Homepage — redirect logged-in users to dashboard
  if (pathname === "/") {
    if (token) {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/dashboard", "/login", "/signup", "/user", "/billing", "/history"],
};
