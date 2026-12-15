import "server-only";
import { cookies } from "next/headers";
import type { UserRole } from "./types";

/** Session cookie for clients and therapists (the admin panel uses its own cookie). */
export const USER_COOKIE = "continum_user";

export type UserSession = { id: number; role: UserRole; name: string; phone: string };

export const panelHome: Record<UserRole, string> = {
  client: "/panel/client",
  therapist: "/panel/therapist",
};

/** Where both roles land after signing in. */
export const signedInHome = "/feed";

export async function getUserToken(): Promise<string | undefined> {
  return (await cookies()).get(USER_COOKIE)?.value;
}

/**
 * Reads identity from the JWT in the httpOnly cookie, for UI only.
 * proxy.ts redirects expired sessions and the .NET API validates every request.
 */
export function decodeUserToken(token: string | undefined): UserSession | null {
  if (!token) return null;
  try {
    const payload = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8"));
    const role = String(payload.role ?? "").toLowerCase();
    if (role !== "client" && role !== "therapist") return null;
    return { id: Number(payload.sub), role, name: payload.name ?? "", phone: payload.unique_name ?? "" };
  } catch {
    return null;
  }
}

export async function getUserSession(): Promise<UserSession | null> {
  return decodeUserToken(await getUserToken());
}

/**
 * Session cookies are Secure (HTTPS only) in production. Set COOKIE_SECURE=false only for
 * plain-http setups such as trying the Docker stack on a LAN address.
 */
const secureCookies = process.env.COOKIE_SECURE ? process.env.COOKIE_SECURE === "true" : process.env.NODE_ENV === "production";

/** Stores a session token from the API in an httpOnly cookie that expires with the token. */
export async function setSessionCookie(name: string, token: string, expiresAt: string) {
  (await cookies()).set(name, token, {
    httpOnly: true,
    secure: secureCookies,
    sameSite: "lax",
    path: "/",
    expires: new Date(/[zZ]|[+-]\d\d:\d\d$/.test(expiresAt) ? expiresAt : `${expiresAt}Z`),
  });
}

/** Only same-site relative paths, never protocol-relative or backslash tricks. */
export function safeNext(next: string | null | undefined): string | null {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return null;
  return next.startsWith("/admin") ? null : next;
}
