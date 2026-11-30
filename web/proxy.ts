import { NextResponse, type NextRequest } from "next/server";

const TOKEN_COOKIE = "cloudops_token";

/**
 * Optimistic route protection (Next 16 "proxy", formerly middleware): sends cookie-less visitors to
 * /login before any page renders. It only checks that a cookie exists; the real validation happens
 * in /bff/auth/session and in the backend guards on every API call.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (pathname !== "/login" && !request.cookies.has(TOKEN_COOKIE)) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = pathname === "/" ? "" : `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|bff).*)"],
};
