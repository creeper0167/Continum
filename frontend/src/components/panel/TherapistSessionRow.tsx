import Link from "next/link";
import { setSessionStatus } from "@/app/panel/actions";
import { faNumber, formatDay, formatPhone, sessionTypeLabels } from "@/lib/format";
import type { TherapistAppointment } from "@/lib/types";
import { StatusBadge } from "./ui";

type Props = {
  appointment: TherapistAppointment;
  /** Page to come back to when the change fails (e.g. the slot is taken). */
  returnTo: string;
  showDate?: boolean;
  /** Hide the client name, e.g. on the client's own page. */
  hideClient?: boolean;
};

/** One session in the therapist panel, with confirm / cancel buttons. */
export function TherapistSessionRow({ appointment: a, returnTo, showDate = false, hideClient = false }: Props) {
  const time = a.startsAt.slice(11, 16);

  return (
    <li className="flex flex-wrap items-start gap-x-4 gap-y-2 py-4">
      <div className="w-16 shrink-0 text-center">
        <p className="text-lg font-extrabold">{faNumber(time)}</p>
        <p className="text-xs text-muted">{faNumber(a.durationMinutes)} دقیقه</p>
      </div>

      <div className="min-w-0 flex-1 space-y-1">
        {showDate && <p className="text-xs font-bold text-brand-700">{formatDay(a.startsAt)}</p>}
        {!hideClient && (
          <p className="font-bold">
            {a.clientId ? (
              <Link href={`/panel/therapist/clients/${a.clientId}`} className="hover:text-brand-700 hover:underline">
                {a.clientName}
              </Link>
            ) : (
              a.clientName
            )}
          </p>
        )}
        <p className="flex flex-wrap items-center gap-2 text-sm text-muted">
          <span>جلسه {sessionTypeLabels[a.sessionType]}</span>
          {!hideClient && (
            <>
              <span aria-hidden>·</span>
              <a href={`tel:${a.clientPhone}`} dir="ltr" className="text-brand-700 hover:underline">
                {formatPhone(a.clientPhone)}
              </a>
            </>
          )}
          <StatusBadge status={a.status} />
        </p>
        {a.note && <p className="rounded-xl bg-surface px-3 py-2 text-sm leading-7 text-muted">«{a.note}»</p>}
        {a.clientJoinedAt && (
          <p className="text-xs text-sky-700">مراجع ساعت {faNumber(a.clientJoinedAt.slice(11, 16))} وارد جلسه تصویری شد.</p>
        )}
        {a.transcriptStatus && (
          <Link
            href={`/panel/therapist/sessions/${a.id}/transcript`}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-violet-700 hover:underline"
          >
            <span aria-hidden>📝</span>
            {a.transcriptStatus === "ready"
              ? "متن جلسه"
              : a.transcriptStatus === "failed"
                ? "متن جلسه (ناموفق)"
                : "متن جلسه در حال آماده‌سازی…"}
          </Link>
        )}
      </div>

      <div className="flex shrink-0 flex-wrap gap-1">
        {a.canJoinVideo && (
          <Link
            href={`/session/${a.id}`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3 py-1.5 text-sm font-bold text-white shadow-sm shadow-sky-600/30 transition hover:bg-sky-700"
          >
            <span aria-hidden>🎥</span> ورود به جلسه
          </Link>
        )}
        {a.status === "pending" && (
          <form action={setSessionStatus.bind(null, a.id, "confirmed", returnTo)}>
            <button className="rounded-xl bg-brand-600 px-3 py-1.5 text-sm font-bold text-white transition hover:bg-brand-700">
              تأیید
            </button>
          </form>
        )}
        {a.status !== "cancelled" && (
          <form action={setSessionStatus.bind(null, a.id, "cancelled", returnTo)}>
            <button className="rounded-xl px-3 py-1.5 text-sm text-red-600 ring-1 ring-red-100 transition hover:bg-red-50">
              لغو
            </button>
          </form>
        )}
      </div>
    </li>
  );
}
