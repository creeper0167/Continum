"use server";

import { API_URL } from "@/lib/api";
import { forwardedFor } from "@/lib/client-ip";
import { getUserToken } from "@/lib/user-session";
import type { AppointmentCreated, ProblemDetails } from "@/lib/types";

export type BookingState = {
  error?: string;
  /** True when the slot was taken meanwhile; the client refreshes availability. */
  conflict?: boolean;
  fieldErrors?: Record<string, string[]>;
  booked?: AppointmentCreated;
};

export async function bookAppointment(_prev: BookingState, formData: FormData): Promise<BookingState> {
  const body = {
    therapistSlug: String(formData.get("therapistSlug") ?? ""),
    startsAt: String(formData.get("startsAt") ?? ""),
    sessionType: String(formData.get("sessionType") ?? "online"),
    note: String(formData.get("note") ?? "").trim() || null,
  };

  if (!body.startsAt) return { error: "لطفاً یک زمان را انتخاب کنید." };

  const token = await getUserToken();
  if (!token) return { error: "برای ثبت نوبت ابتدا وارد حساب کاربری خود شوید." };

  let res: Response;
  try {
    res = await fetch(`${API_URL}/api/appointments`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...(await forwardedFor()) },
      body: JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    return { error: "ارتباط با سرور برقرار نشد. لطفاً دوباره تلاش کنید." };
  }

  if (res.status === 401 || res.status === 403) {
    return { error: "نشست شما معتبر نیست. لطفاً با حساب مراجع دوباره وارد شوید." };
  }
  if (res.status === 429) return { error: "درخواست‌های زیادی ثبت شده است. لطفاً چند دقیقه بعد دوباره تلاش کنید." };

  if (!res.ok) {
    const problem = (await res.json().catch(() => ({}))) as ProblemDetails;
    const fieldErrors = problem.errors
      ? Object.fromEntries(Object.entries(problem.errors).map(([k, v]) => [k.charAt(0).toLowerCase() + k.slice(1), v]))
      : undefined;
    return {
      error: fieldErrors ? "لطفاً اطلاعات فرم را بررسی کنید." : (problem.title ?? "ثبت نوبت ناموفق بود."),
      conflict: res.status === 409,
      fieldErrors,
    };
  }

  return { booked: (await res.json()) as AppointmentCreated };
}
