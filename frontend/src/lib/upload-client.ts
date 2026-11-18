/** Uploads an image through the Next.js route that adds the admin token. Returns its relative URL. */
export async function uploadImage(file: File): Promise<string> {
  const body = new FormData();
  body.append("file", file);
  const res = await fetch("/api/admin/upload", { method: "POST", body });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.title ?? "آپلود ناموفق بود.");
  return data.url as string;
}
