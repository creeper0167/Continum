import "server-only";
import { headers } from "next/headers";

/**
 * Headers to send to the API so its rate limits apply per visitor instead of
 * to the Next.js server as a whole.
 */
export async function forwardedFor(): Promise<Record<string, string>> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip");
  return ip ? { "X-Forwarded-For": ip } : {};
}
