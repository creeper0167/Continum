"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState, useState } from "react";
import { signIn, type AccountFormState } from "@/app/panel/actions";
import { inputClass, SubmitButton } from "@/components/admin/ui";
import type { UserRole } from "@/lib/types";

const roles: { value: UserRole; label: string; hint: string }[] = [
  { value: "client", label: "مراجع", hint: "خواندن پست‌ها، انتخاب درمانگر و رزرو نوبت" },
  { value: "therapist", label: "درمانگر", hint: "انتشار پست، دنبال کردن همکاران و مدیریت جلسات" },
];

export function SignInForm() {
  const searchParams = useSearchParams();
  const next = searchParams.get("next") ?? "";
  const [state, action, pending] = useActionState<AccountFormState, FormData>(signIn, {});
  const [role, setRole] = useState<UserRole>(searchParams.get("role") === "therapist" ? "therapist" : "client");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const expired = searchParams.get("expired") === "1";

  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="role" value={role} />
      <input type="hidden" name="next" value={next} />

      <div role="radiogroup" aria-label="نوع حساب" className="grid grid-cols-2 gap-1 rounded-2xl bg-surface p-1 ring-1 ring-line">
        {roles.map((r) => (
          <button
            key={r.value}
            type="button"
            role="radio"
            aria-checked={role === r.value}
            onClick={() => setRole(r.value)}
            className={`rounded-xl py-2.5 text-sm transition ${role === r.value ? "bg-white font-bold text-brand-700 shadow-sm" : "text-muted hover:text-ink"}`}
          >
            ورود {r.label}
          </button>
        ))}
      </div>
      <p className="-mt-2 text-center text-xs text-muted">{roles.find((r) => r.value === role)?.hint}</p>

      {(state.error || expired) && (
        <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {state.error ?? "نشست شما به پایان رسیده است. دوباره وارد شوید."}
        </p>
      )}

      <label className="block space-y-1.5">
        <span className="text-sm font-medium">شماره موبایل</span>
        <input
          name="phone"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          inputMode="tel"
          autoComplete="username"
          placeholder="۰۹۱۲۳۴۵۶۷۸۹"
          dir="ltr"
          required
          className={`${inputClass} text-right`}
        />
      </label>

      <label className="block space-y-1.5">
        <span className="text-sm font-medium">رمز عبور</span>
        <input
          name="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          dir="ltr"
          required
          className={inputClass}
        />
      </label>

      <SubmitButton pending={pending} className="w-full">
        ورود
      </SubmitButton>

      {role === "client" ? (
        <p className="text-center text-sm text-muted">
          حساب ندارید؟{" "}
          <Link href={`/register${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-bold text-brand-700 hover:underline">
            ثبت‌نام کنید
          </Link>
        </p>
      ) : (
        <p className="text-center text-sm text-muted">
          هنوز عضو نیستید؟{" "}
          <Link href="/register/therapist" className="font-bold text-brand-700 hover:underline">
            درخواست عضویت درمانگر
          </Link>
        </p>
      )}
    </form>
  );
}
