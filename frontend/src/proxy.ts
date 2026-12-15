import { NextResponse, type NextRequest } from "next/server";

const ADMIN_COOKIE = "continum_admin";
const USER_COOKIE = "continum_user";

type Payload = { exp?: number; role?: string };

/** Decodes a JWT payload when its `exp` is still in the future (the signature is checked by the API). */
function livePayload(token: string | undefined): Payload | null {
  if (!token) return null;
  try {
    const part = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(atob(part.padEnd(part.length + ((4 - (part.length % 4)) % 4), "="))) as Payload;
    return Number(payload.exp) * 1000 > Date.now() ? payload : null;
  } catch {
    return null;
  }
}

function toLogin(request: NextRequest, loginPath: string, cookie: string, keepNext: boolean) {
  const { pathname, search } = request.nextUrl;
  const url = new URL(loginPath, request.url);
  if (keepNext) url.searchParams.set("next", pathname + search);
  const response = NextResponse.redirect(url);
  response.cookies.delete(cookie);
  return response;
}

/**
 * Optimistic routing checks. Real authorization happens in the .NET API, which validates the JWT
 * (signature, expiry and role) on every call.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // ---- Admin panel ----
  if (pathname.startsWith("/admin")) {
    if (pathname === "/admin/login" || pathname === "/admin/session-expired") return NextResponse.next();
    if (!livePayload(request.cookies.get(ADMIN_COOKIE)?.value)) {
      return toLogin(request, "/admin/login", ADMIN_COOKIE, pathname !== "/admin");
    }
    return NextResponse.next();
  }

  // ---- Feed, network and the client and therapist panels ----
  const session = livePayload(request.cookies.get(USER_COOKIE)?.value);
  const role = session?.role?.toLowerCase();
  const home = role === "therapist" ? "/panel/therapist" : role === "client" ? "/panel/client" : null;

  // The landing page and the sign-in pages are for visitors; everyone else starts in the feed.
  if (pathname === "/" || pathname === "/login" || pathname.startsWith("/register")) {
    return home ? NextResponse.redirect(new URL("/feed", request.url)) : NextResponse.next();
  }

  if (pathname === "/panel/session-expired") return NextResponse.next();

  // Video sessions are open to both roles; the API checks the caller belongs to the session.
  if (!home) return toLogin(request, "/login", USER_COOKIE, pathname !== "/panel");
  if (pathname.startsWith("/session/")) return NextResponse.next();

  // Send each role to its own panel; /panel/settings is shared.
  const wrongPanel =
    pathname === "/panel" ||
    (role === "client" && pathname.startsWith("/panel/therapist")) ||
    (role === "therapist" && pathname.startsWith("/panel/client"));
  if (wrongPanel) return NextResponse.redirect(new URL(home, request.url));

  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/feed/:path*", "/network", "/admin/:path*", "/panel/:path*", "/session/:path*", "/login", "/register/:path*"],
};
