import Link from "next/link";
import { cancelMyAppointment } from "@/app/panel/actions";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { TherapistAvatar } from "@/components/therapists/TherapistAvatar";
import { faNumber, formatSlot, sessionTypeLabels } from "@/lib/format";
import type { ClientAppointment } from "@/lib/types";
import { StatusBadge } from "./ui";

/** One of the client's own sessions, with a cancel button while it is still ahead. */
export function ClientSessionCard({ appointment: a, returnTo }: { appointment: ClientAppointment; returnTo: string }) {
  return (
    <li className={`flex flex-wrap items-center gap-3 py-4 ${a.status === "cancelled" ? "opacity-60" : ""}`}>
      <TherapistAvatar name={a.therapistName} photoUrl={a.therapistPhotoUrl} accent={a.therapistAccent} className="size-12 text-base" />
      <div className="min-w-0 flex-1 space-y-1">
        <p className="font-bold">{formatSlot(a.startsAt)}</p>
        <p className="flex flex-wrap items-center gap-2 text-sm text-muted">
          {a.therapistSlug ? (
            <Link href={`/therapists/${a.therapistSlug}`} className="hover:text-brand-700 hover:underline">
              {a.therapistName}
            </Link>
          ) : (
            a.therapistName
          )}
          <span aria-hidden>·</span>
          <span>
            {sessionTypeLabels[a.sessionType]} · {faNumber(a.durationMinutes)} دقیقه
          </span>
          <StatusBadge status={a.status} />
        </p>
      </div>
      {a.canJoinVideo && (
        <Link
          href={`/session/${a.id}`}
          className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3 py-1.5 text-sm font-bold text-white shadow-sm shadow-sky-600/30 transition hover:bg-sky-700"
        >
          <span aria-hidden>🎥</span> ورود به جلسه
        </Link>
      )}
      {a.canCancel && (
        <ConfirmButton action={cancelMyAppointment.bind(null, a.id, returnTo)} message="این نوبت لغو شود؟ زمان آن برای دیگران آزاد می‌شود.">
          لغو نوبت
        </ConfirmButton>
      )}
    </li>
  );
}
