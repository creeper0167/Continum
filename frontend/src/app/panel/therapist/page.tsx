import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ApprovalNotice } from "@/components/panel/ApprovalNotice";
import { TherapistSessionRow } from "@/components/panel/TherapistSessionRow";
import { Alert, EmptyState, PageTitle, PanelSkeleton, StatCard, panelCard } from "@/components/panel/ui";
import { TherapistAvatar } from "@/components/therapists/TherapistAvatar";
import { ApiError } from "@/lib/api";
import { faNumber, formatDay } from "@/lib/format";
import { clinicToday } from "@/lib/clinic-time";
import { getTherapistDashboard, orError } from "@/lib/user-api";

export const metadata: Metadata = { title: "داشبورد درمانگر" };

export default function TherapistDashboardPage({ searchParams }: PageProps<"/panel/therapist">) {
  return (
    <div className="mx-auto max-w-6xl">
      <Suspense
        fallback={
          <div className="space-y-5">
            <PanelSkeleton className="h-20" />
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {Array.from({ length: 4 }, (_, i) => (
                <PanelSkeleton key={i} className="h-28" />
              ))}
            </div>
            <PanelSkeleton className="h-80" />
          </div>
        }
      >
        <Dashboard searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Dashboard({ searchParams }: { searchParams: PageProps<"/panel/therapist">["searchParams"] }) {
  const { error } = await searchParams;
  const data = await orError(getTherapistDashboard());
  if (data instanceof ApiError) return <p className="rounded-2xl bg-red-50 p-6 text-red-700">{data.message}</p>;

  const today = await clinicToday();
  const { profile } = data;
  const returnTo = "/panel/therapist";

  return (
    <>
      <PageTitle
        title={`سلام، ${profile.fullName}`}
        subtitle={`امروز ${formatDay(today)}`}
        action={
          profile.isActive && (
            <Link
              href={`/therapists/${profile.slug}`}
              target="_blank"
              className="flex items-center gap-2 rounded-2xl bg-white px-3 py-2 text-sm ring-1 ring-line transition hover:ring-brand-300"
            >
              <TherapistAvatar name={profile.fullName} photoUrl={profile.photoUrl} accent={profile.accent} className="size-7 text-xs" />
              صفحه عمومی من ↗
            </Link>
          )
        }
      />

      {error === "slot-taken" && <Alert>این زمان اکنون نوبت دیگری دارد و نمی‌توان این نوبت را دوباره فعال کرد.</Alert>}
      {!profile.isActive && <ApprovalNotice approval={profile.approval} reason={profile.rejectionReason} />}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="جلسات امروز" value={faNumber(data.todayCount)} />
        <StatCard label="در انتظار تأیید" value={faNumber(data.pendingCount)} tone="amber" hint={data.pendingCount ? "نیاز به بررسی شما" : undefined} />
        <StatCard label="۷ روز آینده" value={faNumber(data.weekCount)} tone="sky" hint="جلسه فعال" />
        <StatCard label="مراجعان" value={faNumber(data.clientCount)} tone="violet" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className={panelCard}>
            <div className="flex items-center justify-between">
              <h2 className="font-bold">جلسات امروز</h2>
              <Link href={`/panel/therapist/calendar?day=${today}`} className="text-sm text-brand-700 hover:underline">
                تقویم کامل
              </Link>
            </div>
            {data.today.length === 0 ? (
              <div className="mt-4">
                <EmptyState icon="☕" title="امروز جلسه‌ای ندارید" />
              </div>
            ) : (
              <ul className="divide-y divide-line">
                {data.today.map((a) => (
                  <TherapistSessionRow key={a.id} appointment={a} returnTo={returnTo} />
                ))}
              </ul>
            )}
          </section>

          <section className={panelCard}>
            <h2 className="font-bold">جلسات پیش رو</h2>
            {data.upcoming.length === 0 ? (
              <p className="mt-3 text-sm text-muted">جلسه دیگری در روزهای آینده ثبت نشده است.</p>
            ) : (
              <ul className="divide-y divide-line">
                {data.upcoming.map((a) => (
                  <TherapistSessionRow key={a.id} appointment={a} returnTo={returnTo} showDate />
                ))}
              </ul>
            )}
          </section>
        </div>

        <section className={`${panelCard} h-fit lg:sticky lg:top-6`}>
          <h2 className="flex items-center gap-2 font-bold">
            درخواست‌های جدید
            {data.pendingCount > 0 && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800">{faNumber(data.pendingCount)}</span>
            )}
          </h2>
          {data.pending.length === 0 ? (
            <p className="mt-3 text-sm leading-7 text-muted">درخواستی در انتظار تأیید نیست.</p>
          ) : (
            <ul className="divide-y divide-line">
              {data.pending.map((a) => (
                <TherapistSessionRow key={a.id} appointment={a} returnTo={returnTo} showDate />
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
