/**
 * Uploads an image through a Next.js route that adds the signed-in token (the admin's by default,
 * or the therapist's with "/api/panel/upload"). Returns its relative URL.
 */
export async function uploadImage(file: File, route = "/api/admin/upload"): Promise<string> {
  const body = new FormData();
  body.append("file", file);
  const res = await fetch(route, { method: "POST", body });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.title ?? "آپلود ناموفق بود.");
  return data.url as string;
}
