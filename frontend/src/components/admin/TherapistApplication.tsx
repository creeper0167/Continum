"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { approveTherapist, rejectTherapist, type FormState } from "@/app/admin/actions";
import { formatDate, formatPhone } from "@/lib/format";
import type { AdminTherapist } from "@/lib/types";
import { ConfirmButton } from "./ConfirmButton";
import { inputClass, SubmitButton } from "./ui";

/** A therapist waiting for approval, with the details to check and the decision. */
export function TherapistApplication({ therapist: t }: { therapist: AdminTherapist }) {
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [state, reject, pending] = useActionState<FormState, FormData>(rejectTherapist.bind(null, t.id), {});

  const details = [
    { label: "عنوان تخصصی", value: t.title },
    { label: "پروانه یا عضویت حرفه‌ای", value: t.license },
    { label: "موبایل", value: t.loginPhone && <span dir="ltr">{formatPhone(t.loginPhone)}</span> },
    { label: "تاریخ ثبت‌نام", value: formatDate(t.createdAt) },
  ];

  return (
    <li className="space-y-4 px-5 py-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="min-w-0 break-words font-bold">{t.fullName}</p>
        <div className="flex items-center gap-1 text-sm">
          <ConfirmButton
            action={approveTherapist.bind(null, t.id)}
            message={`«${t.fullName}» تأیید شود؟ پروفایلش عمومی می‌شود و می‌تواند پست بگذارد.`}
            className="bg-brand-600 font-bold text-white hover:bg-brand-700"
          >
            تأیید
          </ConfirmButton>
          <button
            type="button"
            aria-expanded={rejecting}
            onClick={() => setRejecting(!rejecting)}
            className="rounded-lg px-2.5 py-1.5 text-red-600 hover:bg-red-50"
          >
            رد درخواست
          </button>
          <Link href={`/admin/therapists/${t.id}/edit`} className="rounded-lg px-2.5 py-1.5 text-muted hover:bg-brand-50 hover:text-brand-700">
            پروفایل کامل
          </Link>
        </div>
      </div>

      <dl className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
        {details.map((d) => (
          <div key={d.label} className="min-w-0">
            <dt className="text-xs text-muted">{d.label}</dt>
            <dd className="mt-0.5 break-words">{d.value}</dd>
          </div>
        ))}
      </dl>

      {rejecting && (
        <form action={reject} className="space-y-2">
          <label className="block space-y-1.5">
            <span className="text-sm">دلیل (به درمانگر نشان داده می‌شود)</span>
            <textarea
              name="reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={2}
              maxLength={500}
              required
              className={`${inputClass} resize-y leading-7`}
            />
          </label>
          {state.error && (
            <p role="alert" className="text-sm text-red-600">
              {state.error}
            </p>
          )}
          <SubmitButton pending={pending} variant="secondary">
            ثبت رد درخواست
          </SubmitButton>
        </form>
      )}
    </li>
  );
}
