import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/dashboard")) {
    const token = request.cookies.get("next-auth.session-token");
    if (!token) {
      return NextResponse.redirect(new URL("/login?callbackUrl=/dashboard", request.url));
    }
  }

  if (pathname === "/login" || pathname === "/signup") {
    const token = request.cookies.get("next-auth.session-token");
    if (token) {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard", "/login", "/signup"],
};
