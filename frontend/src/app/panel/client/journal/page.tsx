import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { inputClass } from "@/components/admin/ui";
import { Pagination } from "@/components/blog/Pagination";
import { Alert, EmptyState, PageTitle, PanelSkeleton, panelCard } from "@/components/panel/ui";
import { ApiError } from "@/lib/api";
import { faNumber, formatDate, moodOf } from "@/lib/format";
import { getJournal, orError } from "@/lib/user-api";

export const metadata: Metadata = { title: "دفترچه روزانه" };

type Props = PageProps<"/panel/client/journal">;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || undefined;

export default function JournalPage({ searchParams }: Props) {
  return (
    <div className="mx-auto max-w-4xl">
      <PageTitle
        title="دفترچه روزانه"
        subtitle="یادداشت‌های شما خصوصی است و فقط خودتان آن‌ها را می‌بینید"
        action={
          <Link href="/panel/client/journal/new" className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-bold text-white hover:bg-brand-700">
            ✍️ یادداشت جدید
          </Link>
        }
      />
      <Suspense fallback={<PanelSkeleton className="h-96" />}>
        <Entries searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Entries({ searchParams }: { searchParams: Props["searchParams"] }) {
  const sp = await searchParams;
  const q = first(sp.q);
  const page = Math.max(1, Number(first(sp.page)) || 1);

  const result = await orError(getJournal({ page, q }));
  if (result instanceof ApiError) return <p className="rounded-2xl bg-red-50 p-6 text-red-700">{result.message}</p>;

  const href = (p: number) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (p > 1) params.set("page", String(p));
    const query = params.toString();
    return query ? `/panel/client/journal?${query}` : "/panel/client/journal";
  };

  return (
    <>
      {first(sp.saved) && <Alert tone="success">یادداشت ذخیره شد.</Alert>}
      {first(sp.deleted) && <Alert tone="success">یادداشت حذف شد.</Alert>}

      <div className={panelCard}>
        <form className="mb-5 flex gap-2" role="search">
          <input name="q" defaultValue={q} placeholder="جستجو در یادداشت‌ها…" className={inputClass} />
          <button className="shrink-0 rounded-xl bg-brand-600 px-5 font-bold text-white hover:bg-brand-700">جستجو</button>
        </form>

        {result.items.length === 0 ? (
          <EmptyState icon="📓" title={q ? "یادداشتی پیدا نشد" : "هنوز یادداشتی ننوشته‌اید"}>
            {!q && "نوشتن درباره احساسات و اتفاقات روزانه به شما و درمانگرتان کمک می‌کند الگوها را بهتر ببینید."}
          </EmptyState>
        ) : (
          <ul className="space-y-3">
            {result.items.map((e) => {
              const mood = moodOf(e.mood);
              return (
                <li key={e.id}>
                  <Link
                    href={`/panel/client/journal/${e.id}`}
                    className="flex gap-4 rounded-2xl p-4 ring-1 ring-line transition hover:bg-surface hover:ring-brand-300"
                  >
                    <span
                      className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-50 text-2xl"
                      aria-label={mood?.label ?? "بدون حال‌وهوا"}
                    >
                      {mood?.emoji ?? "📝"}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h2 className="truncate font-bold">{e.title ?? "بدون عنوان"}</h2>
                        <time className="shrink-0 text-xs text-muted">{formatDate(e.createdAt)}</time>
                      </div>
                      <p className="mt-1 line-clamp-2 text-sm leading-7 text-muted">{e.content}</p>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <p className="mt-4 text-sm text-muted">{faNumber(result.totalCount)} یادداشت</p>
      <Pagination page={result.page} totalPages={result.totalPages} buildHref={href} />
    </>
  );
}
