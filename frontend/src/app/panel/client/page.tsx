import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ClientSessionCard } from "@/components/panel/ClientSessionCard";
import { Alert, EmptyState, PageTitle, PanelSkeleton, panelCard } from "@/components/panel/ui";
import { TherapistAvatar } from "@/components/therapists/TherapistAvatar";
import { accentOf } from "@/lib/accents";
import { ApiError } from "@/lib/api";
import { faNumber, formatDate, formatSlot, moodOf, sessionTypeLabels } from "@/lib/format";
import { getJournal, getUpcomingClientAppointments, orError } from "@/lib/user-api";
import { getUserSession } from "@/lib/user-session";

export const metadata: Metadata = { title: "پنل من" };

export default function ClientHomePage({ searchParams }: PageProps<"/panel/client">) {
  return (
    <div className="mx-auto max-w-5xl">
      <Suspense
        fallback={
          <div className="space-y-5">
            <PanelSkeleton className="h-16" />
            <PanelSkeleton className="h-48" />
            <PanelSkeleton className="h-72" />
          </div>
        }
      >
        <Home searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Home({ searchParams }: { searchParams: PageProps<"/panel/client">["searchParams"] }) {
  const [{ error }, session, upcoming, journal] = await Promise.all([
    searchParams,
    getUserSession(),
    orError(getUpcomingClientAppointments(5)),
    orError(getJournal({ page: 1, pageSize: 7 })),
  ]);
  if (upcoming instanceof ApiError) return <p className="rounded-2xl bg-red-50 p-6 text-red-700">{upcoming.message}</p>;
  if (journal instanceof ApiError) return <p className="rounded-2xl bg-red-50 p-6 text-red-700">{journal.message}</p>;

  const [next, ...later] = upcoming;
  const accent = next ? accentOf(next.therapistAccent) : null;
  const moods = [...journal.items].reverse().filter((e) => e.mood);

  return (
    <>
      <PageTitle title={`سلام، ${session?.name ?? ""}`} subtitle="امروز حالتان چطور است؟" />
      {error === "cannot-cancel" && <Alert>این نوبت دیگر قابل لغو نیست.</Alert>}

      {/* Next session */}
      {next && accent ? (
        <section className={`relative overflow-hidden rounded-3xl bg-gradient-to-br p-6 ring-1 ${accent.card}`}>
          <p className={`text-sm font-bold ${accent.text}`}>جلسه بعدی شما</p>
          <div className="mt-3 flex flex-wrap items-center gap-4">
            <TherapistAvatar name={next.therapistName} photoUrl={next.therapistPhotoUrl} accent={next.therapistAccent} className="size-16 text-xl" />
            <div className="min-w-0 flex-1">
              <p className="text-2xl font-extrabold">{formatSlot(next.startsAt)}</p>
              <p className="mt-1 text-muted">
                {next.therapistName} · جلسه {sessionTypeLabels[next.sessionType]} · {faNumber(next.durationMinutes)} دقیقه
              </p>
            </div>
            {next.canJoinVideo ? (
              <Link
                href={`/session/${next.id}`}
                className={`rounded-2xl px-5 py-3 font-bold text-white shadow-lg transition ${accent.button}`}
              >
                🎥 ورود به جلسه تصویری
              </Link>
            ) : (
              <span className={`rounded-full bg-white/80 px-3 py-1 text-sm font-bold ring-1 ${accent.text}`}>
                {next.status === "confirmed" ? "تأییدشده ✓" : "در انتظار تأیید درمانگر"}
              </span>
            )}
          </div>
        </section>
      ) : (
        <section className={panelCard}>
          <EmptyState icon="🌱" title="جلسه‌ای پیش رو ندارید">
            <Link href="/therapists" className="mt-2 inline-block rounded-xl bg-brand-600 px-5 py-2 font-bold text-white hover:bg-brand-700">
              رزرو نوبت مشاوره
            </Link>
          </EmptyState>
        </section>
      )}

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-5">
        <section className={`${panelCard} lg:col-span-3`}>
          <div className="flex items-center justify-between">
            <h2 className="font-bold">نوبت‌های بعدی</h2>
            <Link href="/panel/client/calendar" className="text-sm text-brand-700 hover:underline">
              تقویم جلسات
            </Link>
          </div>
          {upcoming.length === 0 ? (
            <p className="mt-3 text-sm text-muted">نوبتی ثبت نشده است.</p>
          ) : (
            <ul className="divide-y divide-line">
              {(next ? [next, ...later] : later).map((a) => (
                <ClientSessionCard key={a.id} appointment={a} returnTo="/panel/client" />
              ))}
            </ul>
          )}
        </section>

        <section className={`${panelCard} space-y-4 lg:col-span-2`}>
          <div className="flex items-center justify-between">
            <h2 className="font-bold">دفترچه روزانه</h2>
            <Link href="/panel/client/journal" className="text-sm text-brand-700 hover:underline">
              همه یادداشت‌ها
            </Link>
          </div>

          {moods.length > 1 && (
            <div>
              <p className="mb-2 text-xs text-muted">حال‌وهوای یادداشت‌های اخیر</p>
              <div className="flex h-20 items-end gap-1.5" aria-label="نمودار حال‌وهوا">
                {moods.map((e) => (
                  <div key={e.id} className="flex flex-1 flex-col items-center gap-1" title={`${moodOf(e.mood)?.label} · ${formatDate(e.createdAt)}`}>
                    <div className="w-full rounded-t-lg bg-gradient-to-t from-brand-400 to-brand-200" style={{ height: `${(e.mood ?? 0) * 12}px` }} />
                    <span className="text-xs">{moodOf(e.mood)?.emoji}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <Link
            href="/panel/client/journal/new"
            className="block rounded-2xl border-2 border-dashed border-brand-200 py-4 text-center text-sm font-bold text-brand-700 transition hover:border-brand-400 hover:bg-brand-50"
          >
            ✍️ نوشتن یادداشت امروز
          </Link>

          <ul className="space-y-2">
            {journal.items.slice(0, 3).map((e) => (
              <li key={e.id}>
                <Link href={`/panel/client/journal/${e.id}`} className="block rounded-2xl bg-surface p-3 transition hover:bg-brand-50">
                  <p className="flex items-center gap-2 text-sm font-bold">
                    {moodOf(e.mood) && <span aria-label={moodOf(e.mood)?.label}>{moodOf(e.mood)?.emoji}</span>}
                    <span className="truncate">{e.title ?? formatDate(e.createdAt)}</span>
                  </p>
                  <p className="mt-1 line-clamp-2 text-xs leading-6 text-muted">{e.content}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
