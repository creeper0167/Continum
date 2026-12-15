"use server";

import { refresh, updateTag } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { adminFetch, getAdminPost } from "@/lib/admin-api";
import { API_URL, ApiError } from "@/lib/api";
import { POSTS_TAG } from "@/lib/blog";
import { forwardedFor } from "@/lib/client-ip";
import { THERAPISTS_TAG } from "@/lib/therapists";
import { SESSION_COOKIE } from "@/lib/session";
import { setSessionCookie } from "@/lib/user-session";
import type { AdminPost, ProblemDetails } from "@/lib/types";

export type FormState = {
  error?: string;
  fieldErrors?: Record<string, string[]>;
  /** Echoed back so the login form keeps the username after a failed attempt. */
  username?: string;
};

// ---------- Auth ----------

export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const next = String(formData.get("next") ?? "");

  if (!username || !password) {
    return { error: "نام کاربری و رمز عبور را وارد کنید.", username };
  }

  let res: Response;
  try {
    res = await fetch(`${API_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(await forwardedFor()) },
      body: JSON.stringify({ username, password }),
      cache: "no-store",
    });
  } catch {
    return { error: "ارتباط با سرور برقرار نشد.", username };
  }

  if (res.status === 429) return { error: "تعداد تلاش‌ها زیاد است. یک دقیقه دیگر دوباره امتحان کنید.", username };
  if (!res.ok) {
    const problem = (await res.json().catch(() => ({}))) as ProblemDetails;
    return { error: problem.title ?? "ورود ناموفق بود.", username };
  }

  const { token, expiresAt } = (await res.json()) as { token: string; expiresAt: string };
  await setSessionCookie(SESSION_COOKIE, token, expiresAt);

  // Only allow redirects back into the admin panel.
  redirect(next.startsWith("/admin") && !next.startsWith("//") ? next : "/admin");
}

export async function logout() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/admin/login");
}

// ---------- Posts ----------

export async function savePost(_prev: FormState, formData: FormData): Promise<FormState> {
  const id = Number(formData.get("id")) || null;
  const intent = formData.get("intent");

  let tags: string[] = [];
  try {
    tags = JSON.parse(String(formData.get("tags") ?? "[]"));
  } catch {
    tags = [];
  }

  const body = {
    title: String(formData.get("title") ?? ""),
    slug: String(formData.get("slug") ?? ""),
    excerpt: String(formData.get("excerpt") ?? ""),
    content: String(formData.get("content") ?? ""),
    coverImageUrl: String(formData.get("coverImageUrl") ?? ""),
    authorName: String(formData.get("authorName") ?? ""),
    tags,
    isPublished: intent === "publish",
  };

  let saved: AdminPost;
  try {
    saved = await adminFetch<AdminPost>(id ? `/api/admin/posts/${id}` : "/api/admin/posts", {
      method: id ? "PUT" : "POST",
      body: JSON.stringify(body),
    });
  } catch (error) {
    if (error instanceof ApiError) {
      return { error: error.fieldErrors ? "لطفاً خطاهای فرم را برطرف کنید." : error.message, fieldErrors: normalizeKeys(error.fieldErrors) };
    }
    throw error;
  }

  updateTag(POSTS_TAG);
  redirect(`/admin?saved=${saved.id}`);
}

export async function togglePublish(id: number) {
  const post = await getAdminPost(id);
  await adminFetch(`/api/admin/posts/${id}`, {
    method: "PUT",
    body: JSON.stringify({ ...post, isPublished: !post.isPublished }),
  });
  updateTag(POSTS_TAG);
  redirect("/admin");
}

export async function deletePost(id: number) {
  await adminFetch(`/api/admin/posts/${id}`, { method: "DELETE" });
  updateTag(POSTS_TAG);
  redirect("/admin?deleted=1");
}

/** ASP.NET returns PascalCase field names ("Title"); the form uses camelCase. */
function normalizeKeys(errors?: Record<string, string[]>) {
  if (!errors) return undefined;
  return Object.fromEntries(
    Object.entries(errors).map(([key, value]) => [key.charAt(0).toLowerCase() + key.slice(1), value]),
  );
}

// ---------- Feed moderation ----------

export async function removeFeedPost(id: number) {
  await removeFromFeed(`/api/admin/feed/${id}`);
}

export async function removeFeedComment(id: number) {
  await removeFromFeed(`/api/admin/feed/comments/${id}`);
}

/** Already gone (the author deleted it first) counts as done. */
async function removeFromFeed(path: string) {
  try {
    await adminFetch(path, { method: "DELETE" });
  } catch (error) {
    if (!(error instanceof ApiError && error.status === 404)) throw error;
  }
  refresh();
}

// ---------- Therapists ----------

export async function saveTherapist(_prev: FormState, formData: FormData): Promise<FormState> {
  const id = Number(formData.get("id")) || null;
  const parse = <T,>(key: string, fallback: T): T => {
    try {
      return JSON.parse(String(formData.get(key) ?? "")) as T;
    } catch {
      return fallback;
    }
  };
  const fee = Number(String(formData.get("sessionFee") ?? "").replace(/[^\d]/g, ""));

  const body = {
    fullName: String(formData.get("fullName") ?? ""),
    slug: String(formData.get("slug") ?? ""),
    title: String(formData.get("title") ?? ""),
    shortBio: String(formData.get("shortBio") ?? ""),
    bio: String(formData.get("bio") ?? ""),
    photoUrl: String(formData.get("photoUrl") ?? ""),
    specialties: parse<string[]>("specialties", []),
    approaches: parse<string[]>("approaches", []),
    languages: parse<string[]>("languages", []),
    education: parse<string[]>("education", []),
    license: String(formData.get("license") ?? ""),
    yearsOfExperience: Number(formData.get("yearsOfExperience")) || 0,
    sessionMinutes: Number(formData.get("sessionMinutes")) || 60,
    sessionFee: fee > 0 ? fee : null,
    offersOnline: formData.get("offersOnline") === "on",
    offersInPerson: formData.get("offersInPerson") === "on",
    accent: String(formData.get("accent") ?? "teal"),
    isActive: formData.get("isActive") === "on",
    displayOrder: Number(formData.get("displayOrder")) || 0,
    schedule: parse<unknown[]>("schedule", []),
    loginPhone: String(formData.get("loginPhone") ?? "").trim() || null,
    newPassword: String(formData.get("newPassword") ?? "") || null,
  };

  try {
    await adminFetch(id ? `/api/admin/therapists/${id}` : "/api/admin/therapists", {
      method: id ? "PUT" : "POST",
      body: JSON.stringify(body),
    });
  } catch (error) {
    if (error instanceof ApiError) {
      return {
        error: error.fieldErrors ? "لطفاً خطاهای فرم را برطرف کنید." : error.message,
        fieldErrors: normalizeKeys(error.fieldErrors),
      };
    }
    throw error;
  }

  updateTag(THERAPISTS_TAG);
  redirect("/admin/therapists?saved=1");
}

export async function approveTherapist(id: number) {
  try {
    await adminFetch(`/api/admin/therapists/${id}/approve`, { method: "POST" });
  } catch (error) {
    if (error instanceof ApiError && (error.status === 409 || error.status === 404)) redirect("/admin/therapists?error=already-decided");
    throw error;
  }
  updateTag(THERAPISTS_TAG);
  redirect("/admin/therapists?approved=1");
}

export async function rejectTherapist(id: number, _prev: FormState, formData: FormData): Promise<FormState> {
  try {
    await adminFetch(`/api/admin/therapists/${id}/reject`, {
      method: "POST",
      body: JSON.stringify({ reason: String(formData.get("reason") ?? "").trim() }),
    });
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    if (error.status === 409 || error.status === 404) redirect("/admin/therapists?error=already-decided");
    return { error: Object.values(error.fieldErrors ?? {}).flat()[0] ?? error.message };
  }
  // The count in the sidebar is part of the layout, which a redirect alone would leave as it was.
  refresh();
  redirect("/admin/therapists?rejected=1");
}

export async function deleteTherapist(id: number) {
  try {
    await adminFetch(`/api/admin/therapists/${id}`, { method: "DELETE" });
  } catch (error) {
    if (error instanceof ApiError && error.status === 409) redirect("/admin/therapists?error=has-appointments");
    throw error;
  }
  updateTag(THERAPISTS_TAG);
  redirect("/admin/therapists?deleted=1");
}

// ---------- Appointments ----------

export async function setAppointmentStatus(id: number, status: "confirmed" | "cancelled" | "pending", returnTo: string) {
  let conflict = false;
  try {
    await adminFetch(`/api/admin/appointments/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
  } catch (error) {
    if (!(error instanceof ApiError && error.status === 409)) throw error;
    conflict = true;
  }
  const target = returnTo.startsWith("/admin/appointments") ? returnTo : "/admin/appointments";
  redirect(conflict ? `${target}${target.includes("?") ? "&" : "?"}error=slot-taken` : target);
}
