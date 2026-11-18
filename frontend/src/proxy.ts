import { NextResponse, type NextRequest } from "next/server";

const SESSION_COOKIE = "continum_admin";

/** True when the cookie holds a JWT whose `exp` is still in the future (signature is checked by the API). */
function hasLiveSession(token: string | undefined) {
  if (!token) return false;
  try {
    const part = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(atob(part.padEnd(part.length + ((4 - (part.length % 4)) % 4), "=")));
    return Number(payload.exp) * 1000 > Date.now();
  } catch {
    return false;
  }
}

/**
 * Optimistic check: send visitors without a live session to the login page.
 * Real authorization happens in the .NET API, which validates the JWT on every call.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (pathname === "/admin/login" || pathname === "/admin/session-expired") {
    return NextResponse.next();
  }

  if (!hasLiveSession(request.cookies.get(SESSION_COOKIE)?.value)) {
    const loginUrl = new URL("/admin/login", request.url);
    if (pathname !== "/admin") loginUrl.searchParams.set("next", pathname + search);
    const response = NextResponse.redirect(loginUrl);
    response.cookies.delete(SESSION_COOKIE);
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
