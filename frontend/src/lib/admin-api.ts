import "server-only";
import { redirect } from "next/navigation";
import { API_URL, ApiError } from "./api";
import { getToken } from "./session";
import type {
  AdminAppointment,
  AdminFeedPost,
  AdminPost,
  AdminPostListItem,
  AdminTherapist,
  PagedResult,
  ProblemDetails,
} from "./types";

/** Authenticated, uncached call to the admin API. Redirects to login when the token is missing or rejected. */
export async function adminFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = await getToken();
  if (!token) redirect("/admin/login");

  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${token}`);
  if (init.body && !(init.body instanceof FormData)) headers.set("Content-Type", "application/json");

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, { ...init, headers, cache: "no-store" });
  } catch {
    throw new ApiError(503, "ارتباط با سرور برقرار نشد. لطفاً از روشن بودن API مطمئن شوید.");
  }

  if (res.status === 401) redirect("/admin/session-expired");

  if (!res.ok) {
    const problem = (await res.json().catch(() => ({}))) as ProblemDetails;
    throw new ApiError(res.status, problem.title ?? `خطای سرور (${res.status})`, problem.errors);
  }

  return res.status === 204 ? (undefined as T) : ((await res.json()) as T);
}

export function listAdminPosts(params: { page: number; q?: string; status?: string }) {
  const search = new URLSearchParams({ page: String(params.page), pageSize: "20" });
  if (params.q) search.set("q", params.q);
  if (params.status) search.set("status", params.status);
  return adminFetch<PagedResult<AdminPostListItem>>(`/api/admin/posts?${search}`);
}

export function getAdminPost(id: number) {
  return adminFetch<AdminPost>(`/api/admin/posts/${id}`);
}

export function listAdminFeed(page: number) {
  return adminFetch<PagedResult<AdminFeedPost>>(`/api/admin/feed?page=${page}`);
}

export function listAdminTherapists() {
  return adminFetch<AdminTherapist[]>("/api/admin/therapists");
}

export function getAdminTherapist(id: number) {
  return adminFetch<AdminTherapist>(`/api/admin/therapists/${id}`);
}

export function listAppointments(params: { page: number; status?: string; scope?: string; therapistId?: string }) {
  const search = new URLSearchParams({ page: String(params.page), pageSize: "30" });
  if (params.status) search.set("status", params.status);
  if (params.scope) search.set("scope", params.scope);
  if (params.therapistId) search.set("therapistId", params.therapistId);
  return adminFetch<PagedResult<AdminAppointment>>(`/api/admin/appointments?${search}`);
}
