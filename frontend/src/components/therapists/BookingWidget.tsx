"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { bookAppointment, type BookingState } from "@/app/(site)/therapists/actions";
import { accentOf } from "@/lib/accents";
import { faNumber, formatDay, formatSlot, sessionTypeLabels } from "@/lib/format";
import type { AvailabilityDay, SessionType, TherapistDetail, UserRole } from "@/lib/types";

type Props = {
  therapist: Pick<TherapistDetail, "slug" | "fullName" | "offersOnline" | "offersInPerson" | "sessionMinutes" | "accent">;
  days: AvailabilityDay[];
  /** The signed-in visitor, if any. Only clients can book. */
  viewer: { role: UserRole; name: string; phone: string } | null;
};

const field =
  "w-full rounded-xl border border-line bg-white px-4 py-2.5 outline-none transition placeholder:text-muted/60 focus:border-brand-400 focus:ring-4 focus:ring-brand-100";

export function BookingWidget({ therapist, days, viewer }: Props) {
  const router = useRouter();
  const accent = accentOf(therapist.accent);
  const [state, action, pending] = useActionState<BookingState, FormData>(bookAppointment, {});

  const firstOpenDay = days.find((d) => d.slots.some((s) => s.available))?.date ?? days[0]?.date;
  const [date, setDate] = useState(firstOpenDay);
  const [time, setTime] = useState<string | null>(null);
  const [sessionType, setSessionType] = useState<SessionType>(therapist.offersOnline ? "online" : "inPerson");
  const [note, setNote] = useState("");

  // When the chosen slot was taken meanwhile, reload availability from the server.
  useEffect(() => {
    if (state.conflict) router.refresh();
  }, [state, router]);

  const day = days.find((d) => d.date === date);
  // A slot that became unavailable after a refresh counts as not selected.
  const selectedTime = time && day?.slots.some((s) => s.time === time && s.available) ? time : null;
  const startsAt = date && selectedTime ? `${date}T${selectedTime}` : "";

  if (state.booked) {
    return (
      <div className="space-y-4 text-center">
        <div className="mx-auto grid size-16 place-items-center rounded-full bg-brand-100 text-3xl text-brand-700">✓</div>
        <h3 className="text-xl font-extrabold">درخواست نوبت ثبت شد</h3>
        <div className="space-y-1 rounded-2xl bg-surface p-4 text-sm leading-7">
          <p>{state.booked.therapistName}</p>
          <p className="font-bold">{formatSlot(state.booked.startsAt)}</p>
          <p className="text-muted">
            جلسه {sessionTypeLabels[state.booked.sessionType]} · {faNumber(state.booked.durationMinutes)} دقیقه
          </p>
          <p className="text-muted">کد پیگیری: {faNumber(state.booked.id)}</p>
        </div>
        <p className="text-sm leading-7 text-muted">
          وضعیت نوبت را در پنل خود ببینید. پس از تأیید درمانگر، برای هماهنگی نهایی با شماره {faNumber(viewer?.phone ?? "")} تماس
          گرفته می‌شود.
        </p>
        <Link
          href="/panel/client/calendar"
          className={`inline-block rounded-2xl px-5 py-2.5 text-sm font-bold text-white ${accent.button}`}
        >
          مشاهده در تقویم من
        </Link>
      </div>
    );
  }

  const openDays = days.filter((d) => d.slots.length > 0);
  if (openDays.length === 0) {
    return <p className="rounded-2xl bg-surface p-6 text-center text-sm text-muted">در روزهای آینده زمان خالی وجود ندارد.</p>;
  }

  return (
    <form action={action} className="space-y-6">
      <input type="hidden" name="therapistSlug" value={therapist.slug} />
      <input type="hidden" name="startsAt" value={startsAt} />
      <input type="hidden" name="sessionType" value={sessionType} />

      {/* Step 1: day */}
      <fieldset className="min-w-0">
        <legend className="mb-3 text-sm font-bold">۱. انتخاب روز</legend>
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-2 [scrollbar-width:thin]">
          {openDays.map((d) => {
            const free = d.slots.filter((s) => s.available).length;
            const active = d.date === date;
            return (
              <button
                key={d.date}
                type="button"
                disabled={free === 0}
                onClick={() => {
                  setDate(d.date);
                  setTime(null);
                }}
                className={`flex w-20 shrink-0 flex-col items-center gap-0.5 rounded-2xl px-2 py-3 text-sm ring-1 transition disabled:cursor-not-allowed disabled:opacity-40 ${
                  active ? `text-white ring-transparent ${accent.button}` : "bg-white ring-line hover:ring-brand-300"
                }`}
              >
                <span className="font-bold">{formatDay(d.date, "weekday")}</span>
                <span className={active ? "text-white/90" : "text-muted"}>{formatDay(d.date, "day")}</span>
                <span className={`text-[11px] ${active ? "text-white/80" : "text-muted"}`}>
                  {free > 0 ? `${faNumber(free)} زمان` : "پر"}
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Step 2: time */}
      <fieldset>
        <legend className="mb-3 text-sm font-bold">۲. انتخاب ساعت</legend>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {day?.slots.map((slot) => {
            const active = slot.time === selectedTime;
            return (
              <button
                key={slot.time}
                type="button"
                disabled={!slot.available}
                onClick={() => setTime(slot.time)}
                aria-pressed={active}
                className={`rounded-xl py-2.5 text-sm font-medium ring-1 transition disabled:cursor-not-allowed disabled:bg-surface disabled:text-muted/50 disabled:line-through ${
                  active ? `text-white ring-transparent ${accent.button}` : "bg-white ring-line hover:ring-brand-300"
                }`}
              >
                {faNumber(slot.time)}
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-xs text-muted">مدت هر جلسه {faNumber(therapist.sessionMinutes)} دقیقه است.</p>
      </fieldset>

      {/* Step 3: details */}
      <fieldset className="space-y-3">
        <legend className="mb-3 text-sm font-bold">۳. جزئیات جلسه</legend>

        {therapist.offersOnline && therapist.offersInPerson && (
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-surface p-1">
            {(["online", "inPerson"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setSessionType(t)}
                aria-pressed={sessionType === t}
                className={`rounded-lg py-2 text-sm transition ${
                  sessionType === t ? "bg-white font-bold shadow-sm" : "text-muted"
                }`}
              >
                جلسه {sessionTypeLabels[t]}
              </button>
            ))}
          </div>
        )}

        <label className="block space-y-1.5">
          <span className="text-sm">
            توضیحات <span className="text-muted">(اختیاری)</span>
          </span>
          <textarea
            name="note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
            maxLength={500}
            placeholder="اگر نکته‌ای هست که درمانگر پیش از جلسه بداند…"
            className={`${field} resize-y leading-7`}
          />
        </label>
      </fieldset>

      {state.error && (
        <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {state.error}
        </p>
      )}

      <div className="space-y-3">
        {startsAt && (
          <p className="rounded-xl bg-surface px-4 py-3 text-center text-sm">
            زمان انتخابی: <span className="font-bold">{formatSlot(startsAt)}</span>
          </p>
        )}
        {viewer?.role === "client" ? (
          <>
            <p className="text-center text-xs text-muted">
              رزرو به نام <span className="font-bold text-ink">{viewer.name}</span> · {faNumber(viewer.phone)}
            </p>
            <button
              type="submit"
              disabled={pending || !startsAt}
              className={`w-full rounded-2xl py-3.5 font-bold text-white shadow-lg transition disabled:cursor-not-allowed disabled:opacity-50 ${accent.button}`}
            >
              {pending ? "در حال ثبت…" : startsAt ? "ثبت درخواست نوبت" : "ابتدا روز و ساعت را انتخاب کنید"}
            </button>
          </>
        ) : viewer?.role === "therapist" ? (
          <p className="rounded-2xl bg-amber-50 px-4 py-3 text-center text-sm leading-7 text-amber-800">
            شما با حساب درمانگر وارد شده‌اید. برای رزرو نوبت، با حساب مراجع وارد شوید.
          </p>
        ) : (
          <div className="space-y-2 rounded-2xl bg-surface p-4 text-center">
            <p className="text-sm leading-7">برای ثبت نوبت وارد حساب کاربری خود شوید.</p>
            <div className="grid grid-cols-2 gap-2">
              <Link
                href={`/login?next=${encodeURIComponent(`/therapists/${therapist.slug}#booking`)}`}
                className={`rounded-xl py-2.5 text-sm font-bold text-white ${accent.button}`}
              >
                ورود
              </Link>
              <Link
                href={`/register?next=${encodeURIComponent(`/therapists/${therapist.slug}#booking`)}`}
                className="rounded-xl bg-white py-2.5 text-sm font-bold ring-1 ring-line hover:ring-brand-300"
              >
                ثبت‌نام
              </Link>
            </div>
          </div>
        )}
        <p className="text-center text-xs leading-6 text-muted">
          نوبت پس از تأیید نهایی می‌شود. اطلاعات شما فقط برای هماهنگی جلسه استفاده می‌شود.
        </p>
      </div>
    </form>
  );
}
