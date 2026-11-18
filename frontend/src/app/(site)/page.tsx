import Link from "next/link";
import { Suspense } from "react";
import { PostCard, PostGridSkeleton } from "@/components/blog/PostCard";
import { TherapistCard, TherapistCardSkeleton } from "@/components/therapists/TherapistCard";
import { TherapistCarousel } from "@/components/therapists/TherapistCarousel";
import { getPosts } from "@/lib/blog";
import { getTherapists } from "@/lib/therapists";
import { site } from "@/lib/site";

export default function HomePage() {
  return (
    <>
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute -top-32 start-1/2 size-[36rem] rounded-full bg-brand-200/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 end-0 size-[28rem] rounded-full bg-accent-100 blur-3xl" />

        <div className="relative mx-auto max-w-6xl px-4 py-24 text-center sm:py-32">
          <span className="inline-block rounded-full bg-white px-4 py-1.5 text-sm font-medium text-brand-700 shadow-sm ring-1 ring-brand-100">
            {site.tagline}
          </span>
          <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-black leading-[1.5] text-ink sm:text-5xl sm:leading-[1.4]">
            زمان بیشتر برای <span className="text-brand-600">مراجع</span>، کار کمتر برای درمانگر
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-9 text-muted">{site.description}</p>
          <div className="mt-10 flex justify-center gap-3">
            <Link
              href="#therapists"
              className="rounded-full bg-white px-7 py-3 font-bold text-brand-700 shadow-sm ring-1 ring-brand-100 transition hover:ring-brand-300"
            >
              رزرو نوبت مشاوره
            </Link>
            <Link
              href="/blog"
              className="rounded-full bg-brand-600 px-7 py-3 font-bold text-white shadow-lg shadow-brand-600/20 transition hover:bg-brand-700"
            >
              مطالعه وبلاگ
            </Link>
          </div>
        </div>
      </section>

      <section id="therapists" className="mx-auto max-w-6xl px-4 pb-16">
        <div className="mb-2 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold">درمانگر خود را انتخاب کنید</h2>
            <p className="mt-2 text-muted">با متخصصان همکار کانتینوم آشنا شوید و آنلاین نوبت بگیرید</p>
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
            <h2 className="text-2xl font-extrabold">تازه‌ترین نوشته‌ها</h2>
            <p className="mt-2 text-muted">مطالبی درباره سلامت روان، درمان و فناوری</p>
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
