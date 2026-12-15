"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState, useState } from "react";
import { signUp, type AccountFormState } from "@/app/panel/actions";
import { FieldError, inputClass, SubmitButton } from "@/components/admin/ui";

export function SignUpForm() {
  const searchParams = useSearchParams();
  const next = searchParams.get("next") ?? "";
  const [state, action, pending] = useActionState<AccountFormState, FormData>(signUp, {});
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [consent, setConsent] = useState(false);
  const errors = state.fieldErrors ?? {};

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next} />

      {state.error && (
        <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {state.error}
        </p>
      )}

      <label className="block space-y-1.5">
        <span className="text-sm font-medium">نام و نام خانوادگی</span>
        <input
          name="fullName"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          autoComplete="name"
          minLength={2}
          maxLength={100}
          required
          className={inputClass}
        />
        <FieldError messages={errors.fullName} />
      </label>

      <label className="block space-y-1.5">
        <span className="text-sm font-medium">شماره موبایل</span>
        <input
          name="phone"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          inputMode="tel"
          autoComplete="tel"
          placeholder="۰۹۱۲۳۴۵۶۷۸۹"
          dir="ltr"
          required
          className={`${inputClass} text-right`}
        />
        <FieldError messages={errors.phone} />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1.5">
          <span className="text-sm font-medium">رمز عبور</span>
          <input
            name="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
            minLength={8}
            placeholder="حداقل ۸ کاراکتر"
            dir="ltr"
            required
            className={inputClass}
          />
          <FieldError messages={errors.password} />
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm font-medium">تکرار رمز عبور</span>
          <input
            name="confirm"
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            autoComplete="new-password"
            dir="ltr"
            required
            className={inputClass}
          />
          <FieldError messages={errors.confirm} />
        </label>
      </div>

      <label className="flex items-start gap-3 rounded-2xl bg-surface p-4 text-sm leading-7">
        <input
          type="checkbox"
          name="transcriptionConsent"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          className="mt-1.5 size-4 shrink-0 accent-brand-600"
        />
        <span>
          موافقم صدای جلسه‌های تصویری‌ام ضبط و به متن تبدیل شود تا درمانگرم بتواند آن را مرور کند.
          <span className="block text-xs text-muted">
            اختیاری است. متن فقط برای درمانگر همان جلسه قابل مشاهده است، فایل صدا پس از تبدیل حذف می‌شود و هر زمان می‌توانید
            از تنظیمات حساب آن را لغو کنید.
          </span>
        </span>
      </label>

      <SubmitButton pending={pending} className="w-full">
        ساخت حساب
      </SubmitButton>

      <p className="text-center text-sm text-muted">
        قبلاً ثبت‌نام کرده‌اید؟{" "}
        <Link href={`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-bold text-brand-700 hover:underline">
          وارد شوید
        </Link>
      </p>
      <p className="text-center text-sm text-muted">
        درمانگر هستید؟{" "}
        <Link href="/register/therapist" className="font-bold text-brand-700 hover:underline">
          درخواست عضویت درمانگر
        </Link>
      </p>
    </form>
  );
}
