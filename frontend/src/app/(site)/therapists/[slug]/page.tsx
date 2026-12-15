import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Markdown } from "@/components/blog/Markdown";
import { FeedList } from "@/components/feed/FeedList";
import { FollowButton } from "@/components/feed/FollowButton";
import { EmptyState } from "@/components/panel/ui";
import { BookingWidget } from "@/components/therapists/BookingWidget";
import { ProfileTabs } from "@/components/therapists/ProfileTabs";
import { TherapistAvatar } from "@/components/therapists/TherapistAvatar";
import { accentOf } from "@/lib/accents";
import { ApiError } from "@/lib/api";
import { getFeed, getTherapistSocial } from "@/lib/feed";
import { dayNames, faNumber, formatToman, persianWeek, sessionTypeLabels } from "@/lib/format";
import { getAvailability, getTherapist, getTherapistSlugs } from "@/lib/therapists";
import type { TherapistDetail } from "@/lib/types";
import { orError } from "@/lib/user-api";
import { getUserSession } from "@/lib/user-session";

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

  const about = (
    <div className="space-y-10">
      <section>
        {therapist.bio ? <Markdown content={therapist.bio} /> : <p className="text-muted">{therapist.shortBio}</p>}
      </section>
      <Background therapist={therapist} />
      <WeeklySchedule therapist={therapist} />
    </div>
  );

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
            <div className="flex flex-col items-center gap-4 sm:ms-auto">
              <Suspense fallback={<div className="h-24 w-56 animate-pulse rounded-2xl bg-white/60" />}>
                <Social therapist={therapist} />
              </Suspense>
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
        <div className="min-w-0">
          {/* Until the session is known, show the profile text: it is the same for everyone and cached. */}
          <Suspense fallback={about}>
            <PostsAndAbout therapist={therapist} about={about} />
          </Suspense>
        </div>

        <section id="booking" className="min-w-0 scroll-mt-24 lg:sticky lg:top-24 lg:self-start">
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

/** Post and follower counts with the follow button; read live because they depend on the viewer. */
async function Social({ therapist }: { therapist: TherapistDetail }) {
  const [social, session] = await Promise.all([getTherapistSocial(therapist.slug), getUserSession()]);
  if (!social) return null;

  const counts = [
    { label: "پست", value: social.postCount },
    { label: "دنبال‌کننده", value: social.followerCount },
    { label: "دنبال‌شده", value: social.followingCount },
  ];
  const action = "px-8 py-2.5";

  return (
    <>
      <dl className="flex gap-6 text-center">
        {counts.map((c) => (
          <div key={c.label} className="flex flex-col-reverse">
            <dt className="text-xs text-muted">{c.label}</dt>
            <dd className="text-xl font-black">{faNumber(c.value)}</dd>
          </div>
        ))}
      </dl>
      {social.isMe ? (
        <Link href="/panel/therapist/profile" className={`rounded-full bg-white font-bold text-brand-700 ring-1 ring-line hover:ring-brand-300 ${action}`}>
          ویرایش پروفایل
        </Link>
      ) : session ? (
        <FollowButton therapistId={therapist.id} name={therapist.fullName} initial={social.isFollowing} className={action} />
      ) : (
        <Link
          href={`/login?next=${encodeURIComponent(`/therapists/${therapist.slug}`)}`}
          className={`rounded-full bg-brand-600 font-bold text-white hover:bg-brand-700 ${action}`}
        >
          دنبال کردن
        </Link>
      )}
    </>
  );
}

/** Members start on the posts when there are any; visitors start on the profile and are asked to sign in for posts. */
async function PostsAndAbout({ therapist, about }: { therapist: TherapistDetail; about: React.ReactNode }) {
  const session = await getUserSession();

  if (!session) {
    const next = encodeURIComponent(`/therapists/${therapist.slug}`);
    return (
      <ProfileTabs
        initial="about"
        about={about}
        posts={
          <div className="rounded-3xl bg-white p-4 ring-1 ring-line">
            <EmptyState icon="🔒" title={`برای خواندن پست‌های ${therapist.fullName} وارد شوید`}>
              <Link href={`/login?next=${next}`} className="font-bold text-brand-700 hover:underline">
                ورود
              </Link>{" "}
              یا{" "}
              <Link href={`/register?next=${next}`} className="font-bold text-brand-700 hover:underline">
                ثبت‌نام
              </Link>
            </EmptyState>
          </div>
        }
      />
    );
  }

  const query = { therapist: therapist.slug };
  const page = await orError(getFeed(query));
  return (
    <ProfileTabs
      initial={page instanceof ApiError || page.items.length === 0 ? "about" : "posts"}
      about={about}
      posts={
        page instanceof ApiError ? (
          <p className="rounded-2xl bg-red-50 p-6 text-red-700">{page.message}</p>
        ) : (
          <FeedList
            key={`${session.role}-${session.id}`}
            firstPage={page}
            query={query}
            viewerRole={session.role}
            empty={
              <div className="rounded-3xl bg-white p-4 ring-1 ring-line">
                <EmptyState icon="📝" title="هنوز پستی منتشر نشده است" />
              </div>
            }
          />
        )
      }
    />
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

/** Approaches, languages, education and licence; each is left out until it has been filled in. */
function Background({ therapist }: { therapist: TherapistDetail }) {
  const { approaches, languages, education, license } = therapist;

  return (
    <>
      {[
        { title: "رویکردهای درمانی", items: approaches },
        { title: "زبان‌های جلسه", items: languages },
      ].map(
        ({ title, items }) =>
          items.length > 0 && (
            <section key={title}>
              <h2 className="mb-4 text-xl font-extrabold">{title}</h2>
              <ul className="flex flex-wrap gap-2">
                {items.map((item) => (
                  <li key={item} className="rounded-full bg-white px-4 py-1.5 text-sm ring-1 ring-line">
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          ),
      )}

      {(education.length > 0 || license) && (
        <section>
          <h2 className="mb-4 text-xl font-extrabold">تحصیلات و مجوزها</h2>
          <ul className="divide-y divide-line overflow-hidden rounded-2xl bg-white ring-1 ring-line">
            {education.map((entry, i) => (
              <li key={i} className="px-5 py-3 text-sm leading-7">
                <span aria-hidden className="me-2">
                  🎓
                </span>
                {entry}
              </li>
            ))}
            {license && (
              <li className="px-5 py-3 text-sm leading-7">
                <span aria-hidden className="me-2">
                  🪪
                </span>
                {license}
              </li>
            )}
          </ul>
        </section>
      )}
    </>
  );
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
