import Link from "next/link";
import { Suspense } from "react";
import { PostCard, PostGridSkeleton } from "@/components/blog/PostCard";
import { TherapistCard, TherapistCardSkeleton } from "@/components/therapists/TherapistCard";
import { TherapistCarousel } from "@/components/therapists/TherapistCarousel";
import { getPosts } from "@/lib/blog";
import { getTherapists } from "@/lib/therapists";
import { site } from "@/lib/site";

const steps = [
  { icon: "📖", title: "بخوانید", text: "نوشته‌های کوتاه درمانگران درباره اضطراب، رابطه، خواب، کودک و موضوع‌های دیگر را دنبال کنید." },
  { icon: "🤝", title: "انتخاب کنید", text: "با نگاه و شیوه کار هر درمانگر آشنا شوید و کسی را پیدا کنید که با او احساس راحتی می‌کنید." },
  { icon: "🎥", title: "گفت‌وگو کنید", text: "از همان‌جا نوبت بگیرید و جلسه تصویری را در سایت برگزار کنید." },
];

/** For visitors only: proxy.ts sends signed-in members to the feed. */
export default function LandingPage() {
  return (
    <>
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute -top-32 start-1/2 size-[36rem] rounded-full bg-brand-200/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 end-0 size-[28rem] rounded-full bg-accent-100 blur-3xl" />

        <div className="relative mx-auto max-w-6xl px-4 py-20 text-center sm:py-28">
          <span className="inline-block rounded-full bg-white px-4 py-1.5 text-sm font-medium text-brand-700 shadow-sm ring-1 ring-brand-100">
            {site.tagline}
          </span>
          <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-black leading-[1.5] text-ink sm:text-5xl sm:leading-[1.4]">
            درمانگرتان را از <span className="text-brand-600">نوشته‌هایش</span> بشناسید
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-9 text-muted">{site.description}</p>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <Link
              href="/register"
              className="rounded-full bg-brand-600 px-7 py-3 font-bold text-white shadow-lg shadow-brand-600/20 transition hover:bg-brand-700"
            >
              ثبت‌نام و دیدن پست‌ها
            </Link>
            <Link
              href="/register/therapist"
              className="rounded-full bg-white px-7 py-3 font-bold text-brand-700 shadow-sm ring-1 ring-brand-100 transition hover:ring-brand-300"
            >
              درمانگر هستید؟ بپیوندید
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-4 px-4 pb-20 sm:grid-cols-3">
        {steps.map((step) => (
          <div key={step.title} className="rounded-3xl bg-white p-6 ring-1 ring-line">
            <span aria-hidden className="text-3xl">
              {step.icon}
            </span>
            <h2 className="mt-3 text-lg font-extrabold">{step.title}</h2>
            <p className="mt-2 text-sm leading-7 text-muted">{step.text}</p>
          </div>
        ))}
      </section>

      <section id="therapists" className="mx-auto max-w-6xl px-4 pb-16">
        <div className="mb-2 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold">درمانگران کانتینوم</h2>
            <p className="mt-2 text-muted">با درمانگرانی که در کانتینوم می‌نویسند آشنا شوید</p>
          </div>
          <Link href="/therapists" className="shrink-0 text-sm font-bold text-brand-700 hover:text-brand-800">
            همه درمانگران ←
          </Link>
        </div>

        <Suspense
          fallback={
            <div className="flex gap-5 overflow-hidden pt-16 pb-8">
              {Array.from({ length: 4 }, (_, i) => (
                <TherapistCardSkeleton key={i} className="w-[19rem] shrink-0" />
              ))}
            </div>
          }
        >
          <TherapistsRow />
        </Suspense>
      </section>

      <section className="mx-auto max-w-6xl px-4">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold">از وبلاگ کانتینوم</h2>
            <p className="mt-2 text-muted">مطالب بلندتر درباره سلامت روان و درمان</p>
          </div>
          <Link href="/blog" className="shrink-0 text-sm font-bold text-brand-700 hover:text-brand-800">
            همه نوشته‌ها ←
          </Link>
        </div>

        <Suspense fallback={<PostGridSkeleton count={3} />}>
          <LatestPosts />
        </Suspense>
      </section>
    </>
  );
}

async function TherapistsRow() {
  const therapists = await getTherapists();

  if (therapists.length === 0) {
    return <p className="mt-6 rounded-3xl bg-white p-10 text-center text-muted">به‌زودی درمانگران معرفی می‌شوند.</p>;
  }

  return (
    <TherapistCarousel>
      {therapists.map((therapist) => (
        <TherapistCard key={therapist.id} therapist={therapist} className="w-[19rem] shrink-0 snap-start" />
      ))}
    </TherapistCarousel>
  );
}

async function LatestPosts() {
  const { items } = await getPosts({ page: 1, pageSize: 3 });

  if (items.length === 0) {
    return <p className="rounded-3xl bg-white p-10 text-center text-muted">هنوز نوشته‌ای منتشر نشده است.</p>;
  }

  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((post) => (
        <PostCard key={post.id} post={post} />
      ))}
    </div>
  );
}
