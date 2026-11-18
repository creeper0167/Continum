import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Markdown } from "@/components/blog/Markdown";
import { BookingWidget } from "@/components/therapists/BookingWidget";
import { getUserSession } from "@/lib/user-session";
import { TherapistAvatar } from "@/components/therapists/TherapistAvatar";
import { accentOf } from "@/lib/accents";
import { dayNames, faNumber, formatToman, persianWeek, sessionTypeLabels } from "@/lib/format";
import { getAvailability, getTherapist, getTherapistSlugs } from "@/lib/therapists";
import type { TherapistDetail } from "@/lib/types";

type Props = PageProps<"/therapists/[slug]">;

function decodeSlug(raw: string) {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

export async function generateStaticParams() {
  const slugs = await getTherapistSlugs();
  // Cache Components requires at least one entry; other slugs render on demand.
  return slugs.length > 0 ? slugs.map((slug) => ({ slug })) : [{ slug: "placeholder" }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const therapist = await getTherapist(decodeSlug((await params).slug));
  if (!therapist) return { title: "درمانگر پیدا نشد" };
  return {
    title: `${therapist.fullName}، ${therapist.title}`,
    description: therapist.shortBio || `رزرو نوبت با ${therapist.fullName}`,
  };
}

export default function TherapistPage({ params }: Props) {
  return (
    <Suspense fallback={<ProfileSkeleton />}>
      <Profile params={params} />
    </Suspense>
  );
}

async function Profile({ params }: { params: Props["params"] }) {
  const therapist = await getTherapist(decodeSlug((await params).slug));
  if (!therapist) notFound();

  const accent = accentOf(therapist.accent);
  const facts = [
    therapist.yearsOfExperience > 0 && { label: "سابقه", value: `${faNumber(therapist.yearsOfExperience)} سال` },
    { label: "مدت جلسه", value: `${faNumber(therapist.sessionMinutes)} دقیقه` },
    therapist.sessionFee && { label: "هزینه جلسه", value: formatToman(therapist.sessionFee) },
    {
      label: "نوع جلسه",
      value: [therapist.offersOnline && sessionTypeLabels.online, therapist.offersInPerson && sessionTypeLabels.inPerson]
        .filter(Boolean)
        .join(" و "),
    },
  ].filter(Boolean) as { label: string; value: string }[];

  return (
    <div className="pb-10">
      <header className={`bg-gradient-to-b ring-0 ${accent.card}`}>
        <div className="mx-auto max-w-6xl px-4 pt-10 pb-12">
          <nav className="mb-8 text-sm text-muted">
            <Link href="/therapists" className="hover:text-brand-700">
              درمانگران
            </Link>
            <span className="mx-2">/</span>
            <span className="text-ink">{therapist.fullName}</span>
          </nav>

          <div className="flex flex-col items-center gap-6 text-center sm:flex-row sm:text-start">
            <TherapistAvatar
              name={therapist.fullName}
              photoUrl={therapist.photoUrl}
              accent={therapist.accent}
              className="size-32 text-4xl shadow-xl"
            />
            <div>
              <h1 className="text-3xl font-black">{therapist.fullName}</h1>
              <p className={`mt-2 text-lg font-medium ${accent.text}`}>{therapist.title}</p>
              {therapist.specialties.length > 0 && (
                <div className="mt-4 flex flex-wrap justify-center gap-2 sm:justify-start">
                  {therapist.specialties.map((s) => (
                    <span key={s} className={`rounded-full px-3 py-1 text-sm ring-1 ${accent.chip}`}>
                      {s}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          <dl className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {facts.map((f) => (
              <div key={f.label} className="rounded-2xl bg-white/80 p-4 text-center ring-1 ring-white">
                <dt className="text-xs text-muted">{f.label}</dt>
                <dd className="mt-1 font-bold">{f.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-8 px-4 pt-10 lg:grid-cols-[1fr_26rem]">
        <div className="min-w-0 space-y-10">
          <section>
            <h2 className="mb-4 text-xl font-extrabold">درباره درمانگر</h2>
            {therapist.bio ? <Markdown content={therapist.bio} /> : <p className="text-muted">{therapist.shortBio}</p>}
          </section>
          <WeeklySchedule therapist={therapist} />
        </div>

        <section id="booking" className="scroll-mt-24 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-3xl bg-white p-6 shadow-xl shadow-brand-900/5 ring-1 ring-line">
            <h2 className="mb-6 text-xl font-extrabold">رزرو نوبت</h2>
            <Suspense fallback={<BookingSkeleton />}>
              <Booking therapist={therapist} />
            </Suspense>
          </div>
        </section>
      </div>
    </div>
  );
}

/** Availability is read live on every request. */
async function Booking({ therapist }: { therapist: TherapistDetail }) {
  const [days, session] = await Promise.all([getAvailability(therapist.slug), getUserSession()]);
  if (!days) {
    return <p className="text-sm text-red-700">دریافت زمان‌های خالی ممکن نشد. لطفاً صفحه را دوباره بارگذاری کنید.</p>;
  }
  return <BookingWidget therapist={therapist} days={days} viewer={session} />;
}

function WeeklySchedule({ therapist }: { therapist: TherapistDetail }) {
  if (therapist.schedule.length === 0) return null;

  return (
    <section>
      <h2 className="mb-4 text-xl font-extrabold">ساعات کاری</h2>
      <ul className="divide-y divide-line overflow-hidden rounded-2xl bg-white ring-1 ring-line">
        {persianWeek.map((day) => {
          const ranges = therapist.schedule.filter((h) => h.day === day);
          return (
            <li key={day} className="flex items-center justify-between px-5 py-3 text-sm">
              <span className="font-medium">{dayNames[day]}</span>
              <span className={ranges.length ? "" : "text-muted/60"}>
                {ranges.length
                  ? ranges.map((r) => `${faNumber(r.start)} تا ${faNumber(r.end)}`).join("، ")
                  : "تعطیل"}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function BookingSkeleton() {
  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="h-20 w-20 animate-pulse rounded-2xl bg-brand-50" />
        ))}
      </div>
      <div className="grid grid-cols-4 gap-2">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="h-10 animate-pulse rounded-xl bg-brand-50" />
        ))}
      </div>
      <div className="h-12 animate-pulse rounded-2xl bg-brand-50" />
    </div>
  );
}

function ProfileSkeleton() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-14">
      <div className="flex items-center gap-6">
        <div className="size-32 animate-pulse rounded-full bg-brand-50" />
        <div className="flex-1 space-y-3">
          <div className="h-8 w-1/3 animate-pulse rounded bg-brand-50" />
          <div className="h-5 w-1/4 animate-pulse rounded bg-brand-50" />
        </div>
      </div>
      <div className="h-64 animate-pulse rounded-3xl bg-brand-50" />
    </div>
  );
}
