import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/session";

/** The API rejected the token: clear the cookie and go back to the login page. */
export function GET(request: NextRequest) {
  const response = NextResponse.redirect(new URL("/admin/login?expired=1", request.url));
  response.cookies.delete(SESSION_COOKIE);
  return response;
}
