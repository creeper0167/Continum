import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ClientSessionCard } from "@/components/panel/ClientSessionCard";
import { groupByDay, MonthCalendar } from "@/components/panel/MonthCalendar";
import { Alert, EmptyState, PageTitle, PanelSkeleton, panelCard } from "@/components/panel/ui";
import { ApiError } from "@/lib/api";
import { formatDay } from "@/lib/format";
import { clinicToday } from "@/lib/clinic-time";
import { calendarState } from "@/lib/jalali";
import { getClientAppointments, orError } from "@/lib/user-api";

export const metadata: Metadata = { title: "تقویم جلسات" };

type Props = PageProps<"/panel/client/calendar">;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default function ClientCalendarPage({ searchParams }: Props) {
  return (
    <div className="mx-auto max-w-6xl">
      <PageTitle
        title="تقویم جلسات"
        subtitle="همه نوبت‌های شما در یک نگاه"
        action={
          <Link href="/therapists" className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-bold text-white hover:bg-brand-700">
            + رزرو نوبت جدید
          </Link>
        }
      />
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

  const items = await orError(getClientAppointments(month.first, month.last));
  if (items instanceof ApiError) return <p className="rounded-2xl bg-red-50 p-6 text-red-700">{items.message}</p>;

  const events = groupByDay(items, (a) => ({
    id: a.id,
    time: a.startsAt.slice(11, 16),
    label: a.therapistName.replace(/^دکتر\s+/, ""),
    status: a.status,
  }));
  const dayItems = items.filter((a) => a.startsAt.startsWith(selected));
  const returnTo = `/panel/client/calendar?month=${month.first}&day=${selected}`;

  return (
    <>
      {first(sp.error) === "cannot-cancel" && <Alert>این نوبت دیگر قابل لغو نیست.</Alert>}
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_22rem]">
        <MonthCalendar month={month} today={today} selected={selected} events={events} basePath="/panel/client/calendar" />

        <section className={`${panelCard} lg:sticky lg:top-6`}>
          <h2 className="font-bold">{formatDay(selected)}</h2>
          {dayItems.length === 0 ? (
            <div className="mt-4">
              <EmptyState icon="🗓️" title="در این روز جلسه‌ای ندارید" />
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {dayItems.map((a) => (
                <ClientSessionCard key={a.id} appointment={a} returnTo={returnTo} />
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
