import type { Metadata } from "next";
import { Suspense } from "react";
import { groupByDay, MonthCalendar } from "@/components/panel/MonthCalendar";
import { TherapistSessionRow } from "@/components/panel/TherapistSessionRow";
import { Alert, EmptyState, PageTitle, PanelSkeleton, panelCard } from "@/components/panel/ui";
import { ApiError } from "@/lib/api";
import { faNumber, formatDay } from "@/lib/format";
import { clinicToday } from "@/lib/clinic-time";
import { calendarState } from "@/lib/jalali";
import { getTherapistAppointments, orError } from "@/lib/user-api";

export const metadata: Metadata = { title: "تقویم جلسات" };

type Props = PageProps<"/panel/therapist/calendar">;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default function TherapistCalendarPage({ searchParams }: Props) {
  return (
    <div className="mx-auto max-w-6xl">
      <PageTitle title="تقویم جلسات" subtitle="روی هر روز بزنید تا جلسات آن روز را ببینید" />
      <Suspense
        fallback={
          <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
            <PanelSkeleton className="h-[34rem]" />
            <PanelSkeleton className="h-72" />
          </div>
        }
      >
        <Calendar searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Calendar({ searchParams }: { searchParams: Props["searchParams"] }) {
  const sp = await searchParams;
  const today = await clinicToday();
  const { month, selected } = calendarState(first(sp.month), first(sp.day), today);

  const items = await orError(getTherapistAppointments(month.first, month.last));
  if (items instanceof ApiError) return <p className="rounded-2xl bg-red-50 p-6 text-red-700">{items.message}</p>;

  const events = groupByDay(items, (a) => ({
    id: a.id,
    time: a.startsAt.slice(11, 16),
    label: a.clientName,
    status: a.status,
  }));
  const dayItems = items.filter((a) => a.startsAt.startsWith(selected));
  const returnTo = `/panel/therapist/calendar?month=${month.first}&day=${selected}`;
  const activeCount = items.filter((a) => a.status !== "cancelled").length;

  return (
    <>
      {first(sp.error) === "slot-taken" && (
        <Alert>این زمان اکنون نوبت دیگری دارد و نمی‌توان این نوبت را دوباره فعال کرد.</Alert>
      )}
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_22rem]">
        <div>
          <MonthCalendar month={month} today={today} selected={selected} events={events} basePath="/panel/therapist/calendar" />
          <p className="mt-3 text-sm text-muted">{faNumber(activeCount)} جلسه فعال در این ماه</p>
        </div>

        <section className={`${panelCard} lg:sticky lg:top-6`}>
          <h2 className="font-bold">{formatDay(selected)}</h2>
          {dayItems.length === 0 ? (
            <div className="mt-4">
              <EmptyState icon="🗓️" title="جلسه‌ای در این روز نیست" />
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {dayItems.map((a) => (
                <TherapistSessionRow key={a.id} appointment={a} returnTo={returnTo} />
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
