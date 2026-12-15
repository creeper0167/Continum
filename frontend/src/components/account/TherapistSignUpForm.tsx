"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { signUpTherapist, type AccountFormState } from "@/app/panel/actions";
import { FieldError, inputClass, SubmitButton } from "@/components/admin/ui";
import { ApplicationFields } from "./ApplicationFields";

export function TherapistSignUpForm() {
  const [state, action, pending] = useActionState<AccountFormState, FormData>(signUpTherapist, {});
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const errors = state.fieldErrors ?? {};

  return (
    <form action={action} className="space-y-4">
      {state.error && (
        <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {state.error}
        </p>
      )}

      <ApplicationFields errors={errors} />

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

      <SubmitButton pending={pending} className="w-full">
        ارسال درخواست عضویت
      </SubmitButton>

      <div className="space-y-2 text-center text-sm text-muted">
        <p>
          قبلاً ثبت‌نام کرده‌اید؟{" "}
          <Link href="/login?role=therapist" className="font-bold text-brand-700 hover:underline">
            وارد شوید
          </Link>
        </p>
        <p>
          درمانگر نیستید؟{" "}
          <Link href="/register" className="font-bold text-brand-700 hover:underline">
            ثبت‌نام مراجع
          </Link>
        </p>
      </div>
    </form>
  );
}
