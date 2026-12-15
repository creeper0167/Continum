import "server-only";
import { NextResponse } from "next/server";
import { API_URL } from "./api";

/**
 * Forwards an image upload to the .NET API with the caller's token.
 * The JWT lives in an httpOnly cookie, so the browser can't call the API directly.
 */
export async function forwardUpload(request: Request, token: string | undefined, path: string) {
  if (!token) {
    return NextResponse.json({ title: "ابتدا وارد شوید." }, { status: 401 });
  }

  const incoming = await request.formData();
  const file = incoming.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ title: "فایلی انتخاب نشده است." }, { status: 400 });
  }

  const body = new FormData();
  body.append("file", file, file.name);

  try {
    const res = await fetch(`${API_URL}${path}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body,
    });
    const data = await res.json().catch(() => ({ title: "آپلود ناموفق بود." }));
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json({ title: "ارتباط با سرور برقرار نشد." }, { status: 503 });
  }
}
