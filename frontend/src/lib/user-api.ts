import "server-only";
import { redirect } from "next/navigation";
import { API_URL, ApiError } from "./api";
import { getUserToken } from "./user-session";
import type {
  AccountProfile,
  AdminTherapist,
  ClientAppointment,
  JournalEntry,
  PagedResult,
  ProblemDetails,
  TherapistAppointment,
  TherapistClient,
  TherapistClientDetail,
  TherapistDashboard,
  SessionTranscript,
  VideoSessionInfo,
} from "./types";

/** Authenticated, uncached call as the signed-in client or therapist. */
export async function userFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = await getUserToken();
  if (!token) redirect("/login");

  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${token}`);
  if (init.body) headers.set("Content-Type", "application/json");

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, { ...init, headers, cache: "no-store" });
  } catch {
    throw new ApiError(503, "ارتباط با سرور برقرار نشد. لطفاً دوباره تلاش کنید.");
  }

  // Expired, revoked or wrong-role token: clear the cookie and sign in again.
  if (res.status === 401 || res.status === 403) redirect("/panel/session-expired");

  if (!res.ok) {
    const problem = (await res.json().catch(() => ({}))) as ProblemDetails;
    throw new ApiError(res.status, problem.title ?? `خطای سرور (${res.status})`, problem.errors);
  }

  return res.status === 204 ? (undefined as T) : ((await res.json()) as T);
}

/** Returns the ApiError instead of throwing, so pages can render it without JSX inside try/catch. */
export function orError<T>(promise: Promise<T>): Promise<T | ApiError> {
  return promise.catch((e: unknown) => {
    if (e instanceof ApiError) return e;
    throw e;
  });
}

export const getProfile = () => userFetch<AccountProfile>("/api/account/me");

// ---------- Client ----------

export const getClientAppointments = (from: string, to: string) =>
  userFetch<ClientAppointment[]>(`/api/client/appointments?from=${from}&to=${to}`);

export const getUpcomingClientAppointments = (limit = 5) =>
  userFetch<ClientAppointment[]>(`/api/client/appointments/upcoming?limit=${limit}`);

export function getJournal(params: { page: number; q?: string; pageSize?: number }) {
  const search = new URLSearchParams({ page: String(params.page), pageSize: String(params.pageSize ?? 10) });
  if (params.q) search.set("q", params.q);
  return userFetch<PagedResult<JournalEntry>>(`/api/client/journal?${search}`);
}

export const getJournalEntry = (id: number) => userFetch<JournalEntry>(`/api/client/journal/${id}`);

// ---------- Therapist ----------

/** The therapist's own profile, with every editable field. */
export const getTherapistProfile = () => userFetch<AdminTherapist>("/api/therapist/profile");

export const getTherapistDashboard = () => userFetch<TherapistDashboard>("/api/therapist/dashboard");

export const getTherapistAppointments = (from: string, to: string) =>
  userFetch<TherapistAppointment[]>(`/api/therapist/appointments?from=${from}&to=${to}`);

export const getTherapistClients = (q?: string) =>
  userFetch<TherapistClient[]>(`/api/therapist/clients${q ? `?q=${encodeURIComponent(q)}` : ""}`);

export const getTherapistClient = (id: number) => userFetch<TherapistClientDetail>(`/api/therapist/clients/${id}`);

// ---------- Video sessions ----------

export const getVideoSession = (appointmentId: number) => userFetch<VideoSessionInfo>(`/api/sessions/${appointmentId}`);

export const getSessionTranscript = (appointmentId: number) =>
  userFetch<SessionTranscript>(`/api/therapist/appointments/${appointmentId}/transcript`);
