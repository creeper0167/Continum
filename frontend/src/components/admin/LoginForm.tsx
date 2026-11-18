"use client";

import { useSearchParams } from "next/navigation";
import { useActionState } from "react";
import { login, type FormState } from "@/app/admin/actions";
import { inputClass, SubmitButton } from "./ui";

export function LoginForm() {
  const searchParams = useSearchParams();
  const [state, action, pending] = useActionState<FormState, FormData>(login, {});
  const expired = searchParams.get("expired") === "1";

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={searchParams.get("next") ?? ""} />

      {(state.error || expired) && (
        <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {state.error ?? "نشست شما منقضی شده است. دوباره وارد شوید."}
        </p>
      )}

      <label className="block space-y-1.5">
        <span className="text-sm font-medium">نام کاربری</span>
        <input name="username" defaultValue={state.username} autoComplete="username" dir="ltr" required className={inputClass} />
      </label>

      <label className="block space-y-1.5">
        <span className="text-sm font-medium">رمز عبور</span>
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          dir="ltr"
          required
          className={inputClass}
        />
      </label>

      <SubmitButton pending={pending} className="w-full">
        ورود
      </SubmitButton>
    </form>
  );
}
