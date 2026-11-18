import { NextResponse, type NextRequest } from "next/server";
import { USER_COOKIE } from "@/lib/user-session";

/** The API rejected the token (expired, revoked or wrong role): clear the cookie and sign in again. */
export function GET(request: NextRequest) {
  const response = NextResponse.redirect(new URL("/login?expired=1", request.url));
  response.cookies.delete(USER_COOKIE);
  return response;
}
