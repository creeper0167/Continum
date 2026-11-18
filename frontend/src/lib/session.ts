import "server-only";
import { cookies } from "next/headers";

export const SESSION_COOKIE = "continum_admin";

export type AdminSession = { username: string; name: string };

export async function getToken(): Promise<string | undefined> {
  return (await cookies()).get(SESSION_COOKIE)?.value;
}

/**
 * Reads the admin's display identity from the JWT stored in the httpOnly cookie.
 * Nothing is verified here: proxy.ts redirects expired sessions to login and the
 * .NET API validates signature and expiry on every request. Use this for UI only.
 */
export function decodeToken(token: string | undefined): AdminSession | null {
  if (!token) return null;
  try {
    const payload = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8"));
    return { username: payload.unique_name ?? "", name: payload.name ?? "" };
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<AdminSession | null> {
  return decodeToken(await getToken());
}
