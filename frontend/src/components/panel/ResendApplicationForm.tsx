"use client";

import { useActionState } from "react";
import { resendApplication, type AccountFormState } from "@/app/panel/actions";
import { ApplicationFields } from "@/components/account/ApplicationFields";
import { SubmitButton } from "@/components/admin/ui";
import type { AdminTherapist } from "@/lib/types";
import { Alert, panelCard } from "./ui";

export function ResendApplicationForm({ initial }: { initial: Pick<AdminTherapist, "fullName" | "title" | "license"> }) {
  const [state, action, pending] = useActionState<AccountFormState, FormData>(resendApplication, {});

  return (
    <form action={action} className={`${panelCard} space-y-4`}>
      {state.error && <Alert>{state.error}</Alert>}
      <ApplicationFields initial={initial} errors={state.fieldErrors ?? {}} />
      <SubmitButton pending={pending}>ارسال دوباره درخواست</SubmitButton>
    </form>
  );
}
