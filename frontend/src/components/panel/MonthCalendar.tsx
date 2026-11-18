import Link from "next/link";
import { dayNames, faNumber, persianWeek } from "@/lib/format";
import { dayNumber, weekColumn, type JalaliMonth } from "@/lib/jalali";
import type { AppointmentStatus } from "@/lib/types";

export type CalendarEvent = { id: number; time: string; label: string; status: AppointmentStatus };

type Props = {
  month: JalaliMonth;
  today: string;
  selected: string;
  /** Events keyed by "yyyy-MM-dd". */
  events: Record<string, CalendarEvent[]>;
  basePath: string;
};

const chip: Record<AppointmentStatus, string> = {
  confirmed: "bg-brand-100 text-brand-800",
  pending: "bg-amber-100 text-amber-800",
  cancelled: "bg-slate-100 text-slate-400 line-through",
};

const dot: Record<AppointmentStatus, string> = {
  confirmed: "bg-brand-500",
  pending: "bg-amber-500",
  cancelled: "bg-slate-300",
};

/** Saturday-first Jalali month grid. Each day links to itself so the page can list that day's sessions. */
export function MonthCalendar({ month, today, selected, events, basePath }: Props) {
  const href = (params: { month: string; day?: string }) =>
    `${basePath}?month=${params.month}${params.day ? `&day=${params.day}` : ""}`;
  const leading = weekColumn(month.first);

  return (
    <div className="rounded-3xl bg-white p-3 ring-1 ring-line sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-2">
        <Link
          href={href({ month: month.prev })}
          className="grid size-9 place-items-center rounded-full text-lg ring-1 ring-line transition hover:bg-brand-50 hover:ring-brand-200"
          aria-label="ماه قبل"
        >
          →
        </Link>
        <div className="text-center">
          <h2 className="text-lg font-extrabold">{month.label}</h2>
          {(today < month.first || today > month.last) && (
            <Link href={href({ month: today, day: today })} className="text-xs text-brand-700 hover:underline">
              بازگشت به امروز
            </Link>
          )}
        </div>
        <Link
          href={href({ month: month.next })}
          className="grid size-9 place-items-center rounded-full text-lg ring-1 ring-line transition hover:bg-brand-50 hover:ring-brand-200"
          aria-label="ماه بعد"
        >
          ←
        </Link>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-muted">
        {persianWeek.map((d) => (
          <div key={d} className="py-1">
            <span className="sm:hidden">{dayNames[d].slice(0, 1)}</span>
            <span className="hidden sm:inline">{dayNames[d]}</span>
          </div>
        ))}
      </div>

      <div className="mt-1 grid grid-cols-7 gap-1">
        {Array.from({ length: leading }, (_, i) => (
          <div key={`blank-${i}`} aria-hidden />
        ))}
        {month.days.map((iso) => {
          const list = events[iso] ?? [];
          const isSelected = iso === selected;
          const isToday = iso === today;
          const active = list.filter((e) => e.status !== "cancelled").length;
          return (
            <Link
              key={iso}
              href={href({ month: month.first, day: iso })}
              aria-current={isSelected ? "date" : undefined}
              aria-label={`${dayNumber(iso)}${active ? `، ${faNumber(active)} جلسه` : ""}`}
              className={`flex min-h-14 flex-col gap-1 rounded-xl p-1.5 text-start ring-1 transition sm:min-h-24 sm:p-2 ${
                isSelected
                  ? "bg-brand-50 ring-brand-400"
                  : "ring-line hover:bg-surface hover:ring-brand-200"
              } ${iso < today ? "opacity-70" : ""}`}
            >
              <span
                className={`grid size-6 place-items-center rounded-full text-xs font-bold sm:text-sm ${
                  isToday ? "bg-brand-600 text-white" : ""
                }`}
              >
                {dayNumber(iso)}
              </span>

              {/* Phones: dots. Larger screens: time and name chips. */}
              <span className="flex flex-wrap gap-0.5 sm:hidden">
                {list.slice(0, 4).map((e) => (
                  <span key={e.id} className={`size-1.5 rounded-full ${dot[e.status]}`} />
                ))}
              </span>
              <span className="hidden flex-col gap-0.5 sm:flex">
                {list.slice(0, 2).map((e) => (
                  <span key={e.id} className={`truncate rounded-md px-1.5 py-0.5 text-[11px] leading-5 ${chip[e.status]}`}>
                    {faNumber(e.time)} {e.label}
                  </span>
                ))}
                {list.length > 2 && <span className="px-1 text-[11px] text-muted">+{faNumber(list.length - 2)} مورد</span>}
              </span>
            </Link>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap gap-4 text-xs text-muted">
        <span className="flex items-center gap-1.5"><span className={`size-2 rounded-full ${dot.confirmed}`} /> تأییدشده</span>
        <span className="flex items-center gap-1.5"><span className={`size-2 rounded-full ${dot.pending}`} /> در انتظار تأیید</span>
        <span className="flex items-center gap-1.5"><span className={`size-2 rounded-full ${dot.cancelled}`} /> لغوشده</span>
      </div>
    </div>
  );
}

/** Groups items with a "yyyy-MM-ddTHH:mm" start time by day. */
export function groupByDay<T extends { startsAt: string }>(items: T[], toEvent: (item: T) => CalendarEvent) {
  const map: Record<string, CalendarEvent[]> = {};
  for (const item of items) (map[item.startsAt.slice(0, 10)] ??= []).push(toEvent(item));
  return map;
}
