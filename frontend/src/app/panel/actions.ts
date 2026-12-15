"use server";

import { refresh, updateTag } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { API_URL, ApiError } from "@/lib/api";
import { forwardedFor } from "@/lib/client-ip";
import { THERAPISTS_TAG } from "@/lib/therapists";
import type { AppointmentStatus, ProblemDetails, UserRole, VideoJoin, WorkingHours } from "@/lib/types";
import { userFetch } from "@/lib/user-api";
import { safeNext, setSessionCookie, signedInHome, USER_COOKIE } from "@/lib/user-session";

export type AccountFormState = {
  error?: string;
  fieldErrors?: Record<string, string[]>;
  /** Shown after a successful save that stays on the page. */
  message?: string;
};

type Session = { token: string; expiresAt: string; role: UserRole; displayName: string };

const camel = (errors?: Record<string, string[]>) =>
  errors ? Object.fromEntries(Object.entries(errors).map(([k, v]) => [k.charAt(0).toLowerCase() + k.slice(1), v])) : undefined;

function fromApiError(error: unknown, fallback: string): AccountFormState {
  if (!(error instanceof ApiError)) throw error;
  const fieldErrors = camel(error.fieldErrors);
  return { error: fieldErrors ? "لطفاً خطاهای فرم را برطرف کنید." : error.message || fallback, fieldErrors };
}

/** Sign-in and sign-up go through here: unauthenticated, rate-limited per visitor IP. */
async function postAccount(path: string, body: unknown): Promise<Session | AccountFormState> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(await forwardedFor()) },
      body: JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    return { error: "ارتباط با سرور برقرار نشد. لطفاً دوباره تلاش کنید." };
  }

  if (res.status === 429) return { error: "تعداد تلاش‌ها زیاد است. یک دقیقه دیگر دوباره امتحان کنید." };
  if (!res.ok) {
    const problem = (await res.json().catch(() => ({}))) as ProblemDetails;
    const fieldErrors = camel(problem.errors);
    return { error: fieldErrors ? "لطفاً خطاهای فرم را برطرف کنید." : (problem.title ?? "درخواست ناموفق بود."), fieldErrors };
  }
  return (await res.json()) as Session;
}

// ---------- Sign in / sign up ----------

export async function signIn(_prev: AccountFormState, formData: FormData): Promise<AccountFormState> {
  const role: UserRole = formData.get("role") === "therapist" ? "therapist" : "client";
  const phone = String(formData.get("phone") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!phone || !password) return { error: "شماره موبایل و رمز عبور را وارد کنید." };

  const result = await postAccount("/api/account/login", { role, phone, password });
  if (!("token" in result)) return result;

  await setSessionCookie(USER_COOKIE, result.token, result.expiresAt);
  redirect(safeNext(String(formData.get("next") ?? "")) ?? signedInHome);
}

export async function signUp(_prev: AccountFormState, formData: FormData): Promise<AccountFormState> {
  const fullName = String(formData.get("fullName") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (password !== String(formData.get("confirm") ?? "")) {
    return { error: "لطفاً خطاهای فرم را برطرف کنید.", fieldErrors: { confirm: ["تکرار رمز عبور یکسان نیست."] } };
  }

  const transcriptionConsent = formData.get("transcriptionConsent") === "on";
  const result = await postAccount("/api/account/register", { fullName, phone, password, transcriptionConsent });
  if (!("token" in result)) return result;

  await setSessionCookie(USER_COOKIE, result.token, result.expiresAt);
  redirect(safeNext(String(formData.get("next") ?? "")) ?? signedInHome);
}

const applicationOf = (formData: FormData) => ({
  fullName: String(formData.get("fullName") ?? "").trim(),
  title: String(formData.get("title") ?? "").trim(),
  license: String(formData.get("license") ?? "").trim(),
});

/** Therapists can sign in at once; the admin decides when they become public. */
export async function signUpTherapist(_prev: AccountFormState, formData: FormData): Promise<AccountFormState> {
  const phone = String(formData.get("phone") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (password !== String(formData.get("confirm") ?? "")) {
    return { error: "لطفاً خطاهای فرم را برطرف کنید.", fieldErrors: { confirm: ["تکرار رمز عبور یکسان نیست."] } };
  }

  const result = await postAccount("/api/account/register-therapist", { ...applicationOf(formData), phone, password });
  if (!("token" in result)) return result;

  await setSessionCookie(USER_COOKIE, result.token, result.expiresAt);
  redirect("/panel/therapist");
}

/** Corrects and resends an application the admin declined. */
export async function resendApplication(_prev: AccountFormState, formData: FormData): Promise<AccountFormState> {
  try {
    const session = await userFetch<Session>("/api/account/application", {
      method: "PUT",
      body: JSON.stringify(applicationOf(formData)),
    });
    await setSessionCookie(USER_COOKIE, session.token, session.expiresAt);
  } catch (error) {
    return fromApiError(error, "ارسال درخواست ناموفق بود.");
  }
  redirect("/panel/therapist");
}

export async function signOut() {
  (await cookies()).delete(USER_COOKIE);
  redirect("/");
}

// ---------- Settings ----------

export async function updateProfile(_prev: AccountFormState, formData: FormData): Promise<AccountFormState> {
  try {
    const session = await userFetch<Session>("/api/account/profile", {
      method: "PUT",
      body: JSON.stringify({ fullName: String(formData.get("fullName") ?? "").trim() }),
    });
    await setSessionCookie(USER_COOKIE, session.token, session.expiresAt);
  } catch (error) {
    return fromApiError(error, "ذخیره ناموفق بود.");
  }
  refresh();
  return { message: "نام شما ذخیره شد." };
}

export async function updateConsent(_prev: AccountFormState, formData: FormData): Promise<AccountFormState> {
  const transcriptionConsent = formData.get("transcriptionConsent") === "on";
  try {
    await userFetch("/api/account/consent", { method: "PUT", body: JSON.stringify({ transcriptionConsent }) });
  } catch (error) {
    return fromApiError(error, "ذخیره ناموفق بود.");
  }
  refresh();
  return {
    message: transcriptionConsent
      ? "موافقت شما ثبت شد. جلسه‌های تصویری بعدی برای درمانگرتان به متن تبدیل می‌شوند."
      : "موافقت شما لغو شد. جلسه‌های بعدی ضبط نمی‌شوند.",
  };
}

export async function changePassword(_prev: AccountFormState, formData: FormData): Promise<AccountFormState> {
  const newPassword = String(formData.get("newPassword") ?? "");
  if (newPassword !== String(formData.get("confirm") ?? "")) {
    return { error: "لطفاً خطاهای فرم را برطرف کنید.", fieldErrors: { confirm: ["تکرار رمز عبور یکسان نیست."] } };
  }
  try {
    await userFetch("/api/account/password", {
      method: "PUT",
      body: JSON.stringify({ currentPassword: String(formData.get("currentPassword") ?? ""), newPassword }),
    });
  } catch (error) {
    return fromApiError(error, "تغییر رمز ناموفق بود.");
  }
  return { message: "رمز عبور تغییر کرد." };
}

// ---------- Client: sessions and journal ----------

const panelPath = (returnTo: string) => (returnTo.startsWith("/panel/") ? returnTo : "/panel");
const withError = (returnTo: string, error: string) =>
  `${panelPath(returnTo)}${returnTo.includes("?") ? "&" : "?"}error=${error}`;

export async function cancelMyAppointment(id: number, returnTo: string) {
  try {
    await userFetch(`/api/client/appointments/${id}/cancel`, { method: "POST" });
  } catch (error) {
    if (error instanceof ApiError && error.status === 409) redirect(withError(returnTo, "cannot-cancel"));
    throw error;
  }
  refresh();
}

export async function saveJournalEntry(_prev: AccountFormState, formData: FormData): Promise<AccountFormState> {
  const id = Number(formData.get("id")) || null;
  const mood = Number(formData.get("mood")) || null;
  const body = {
    title: String(formData.get("title") ?? "").trim() || null,
    content: String(formData.get("content") ?? ""),
    mood,
  };

  try {
    await userFetch(id ? `/api/client/journal/${id}` : "/api/client/journal", {
      method: id ? "PUT" : "POST",
      body: JSON.stringify(body),
    });
  } catch (error) {
    return fromApiError(error, "ذخیره یادداشت ناموفق بود.");
  }
  redirect("/panel/client/journal?saved=1");
}

export async function deleteJournalEntry(id: number) {
  await userFetch(`/api/client/journal/${id}`, { method: "DELETE" });
  redirect("/panel/client/journal?deleted=1");
}

// ---------- Therapist ----------

export async function setSessionStatus(id: number, status: AppointmentStatus, returnTo: string) {
  try {
    await userFetch(`/api/therapist/appointments/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) });
  } catch (error) {
    if (error instanceof ApiError && error.status === 409) redirect(withError(returnTo, "slot-taken"));
    throw error;
  }
  refresh();
}

export async function addClientNote(clientId: number, _prev: AccountFormState, formData: FormData): Promise<AccountFormState> {
  try {
    await userFetch(`/api/therapist/clients/${clientId}/notes`, {
      method: "POST",
      body: JSON.stringify({ content: String(formData.get("content") ?? "") }),
    });
  } catch (error) {
    return fromApiError(error, "ثبت یادداشت ناموفق بود.");
  }
  refresh();
  return { message: "یادداشت ثبت شد." };
}

export async function deleteClientNote(noteId: number) {
  await userFetch(`/api/therapist/notes/${noteId}`, { method: "DELETE" });
  refresh();
}

export type ProfileInput = {
  shortBio: string;
  bio: string;
  photoUrl: string;
  specialties: string[];
  approaches: string[];
  languages: string[];
  education: string[];
  yearsOfExperience: number;
  sessionMinutes: number;
  sessionFee: number | null;
  offersOnline: boolean;
  offersInPerson: boolean;
  accent: string;
  schedule: WorkingHours[];
};

/** Saves the therapist's own public profile and refreshes the cached public pages. */
export async function saveTherapistProfile(_prev: AccountFormState, input: ProfileInput): Promise<AccountFormState> {
  try {
    await userFetch("/api/therapist/profile", { method: "PUT", body: JSON.stringify(input) });
  } catch (error) {
    return fromApiError(error, "ذخیره پروفایل ناموفق بود.");
  }
  updateTag(THERAPISTS_TAG);
  return { message: "پروفایل ذخیره شد." };
}

// ---------- Video sessions ----------

/** Gets a short-lived LiveKit room token for the caller's session; the API checks who they are and the time window. */
export async function joinVideoSession(appointmentId: number): Promise<{ join?: VideoJoin; error?: string }> {
  try {
    return { join: await userFetch<VideoJoin>(`/api/sessions/${appointmentId}/join`, { method: "POST" }) };
  } catch (error) {
    if (error instanceof ApiError) return { error: error.message };
    throw error;
  }
}
