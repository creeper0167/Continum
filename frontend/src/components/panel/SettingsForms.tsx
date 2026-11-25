"use client";

import { useActionState, useState } from "react";
import { changePassword, updateConsent, updateProfile, type AccountFormState } from "@/app/panel/actions";
import { FieldError, inputClass, SubmitButton } from "@/components/admin/ui";
import { Alert, panelCard } from "./ui";

export function ProfileForm({ fullName: initial }: { fullName: string }) {
  const [state, action, pending] = useActionState<AccountFormState, FormData>(updateProfile, {});
  const [fullName, setFullName] = useState(initial);

  return (
    <form action={action} className={`${panelCard} space-y-4`}>
      <h2 className="font-bold">مشخصات</h2>
      {state.error && <Alert>{state.error}</Alert>}
      {state.message && <Alert tone="success">{state.message}</Alert>}
      <label className="block space-y-1.5">
        <span className="text-sm">نام و نام خانوادگی</span>
        <input
          name="fullName"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          minLength={2}
          maxLength={100}
          required
          className={inputClass}
        />
        <FieldError messages={state.fieldErrors?.fullName} />
      </label>
      <SubmitButton pending={pending}>ذخیره</SubmitButton>
    </form>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState<AccountFormState, FormData>(changePassword, {});
  const [values, setValues] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const errors = state.fieldErrors ?? {};
  const field = (name: keyof typeof values, label: string, autoComplete: string) => (
    <label className="block space-y-1.5">
      <span className="text-sm">{label}</span>
      <input
        name={name}
        type="password"
        value={values[name]}
        onChange={(e) => setValues((v) => ({ ...v, [name]: e.target.value }))}
        autoComplete={autoComplete}
        minLength={name === "currentPassword" ? undefined : 8}
        dir="ltr"
        required
        className={inputClass}
      />
      <FieldError messages={errors[name]} />
    </label>
  );

  return (
    <form action={action} className={`${panelCard} space-y-4`}>
      <h2 className="font-bold">تغییر رمز عبور</h2>
      {state.error && <Alert>{state.error}</Alert>}
      {state.message && <Alert tone="success">{state.message}</Alert>}
      {field("currentPassword", "رمز عبور فعلی", "current-password")}
      <div className="grid gap-4 sm:grid-cols-2">
        {field("newPassword", "رمز عبور جدید", "new-password")}
        {field("confirm", "تکرار رمز جدید", "new-password")}
      </div>
      <SubmitButton pending={pending}>تغییر رمز</SubmitButton>
    </form>
  );
}

export function ConsentForm({ consent: initial }: { consent: boolean }) {
  const [state, action, pending] = useActionState<AccountFormState, FormData>(updateConsent, {});
  const [consent, setConsent] = useState(initial);

  return (
    <form action={action} className={`${panelCard} space-y-4`}>
      <h2 className="font-bold">تبدیل جلسه‌ها به متن</h2>
      {state.error && <Alert>{state.error}</Alert>}
      {state.message && <Alert tone="success">{state.message}</Alert>}
      <label className="flex items-start gap-3 text-sm leading-7">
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
            متن فقط برای درمانگر همان جلسه قابل مشاهده است و فایل صدا پس از تبدیل حذف می‌شود. تغییر از جلسه بعدی اعمال می‌شود.
          </span>
        </span>
      </label>
      <SubmitButton pending={pending}>ذخیره</SubmitButton>
    </form>
  );
}
