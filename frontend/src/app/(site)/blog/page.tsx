import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Pagination } from "@/components/blog/Pagination";
import { PostCard, PostGridSkeleton } from "@/components/blog/PostCard";
import { getPosts, getTags } from "@/lib/blog";
import { faNumber } from "@/lib/format";

export const metadata: Metadata = {
  title: "وبلاگ",
  description: "مقاله‌هایی درباره سلامت روان، روان‌درمانی و نقش هوش مصنوعی در کار درمانگران.",
};

type Filters = { page: number; tag?: string; q?: string };

function first(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value)?.trim() || undefined;
}

function buildHref({ page, tag, q }: Filters) {
  const params = new URLSearchParams();
  if (tag) params.set("tag", tag);
  if (q) params.set("q", q);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `/blog?${query}` : "/blog";
}

export default function BlogPage({ searchParams }: PageProps<"/blog">) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-14">
      <header className="mb-10 text-center">
        <h1 className="text-3xl font-black sm:text-4xl">وبلاگ</h1>
        <p className="mx-auto mt-4 max-w-xl leading-8 text-muted">
          نوشته‌هایی درباره سلامت روان، روان‌درمانی و نقش هوش مصنوعی در کار درمانگران
        </p>
      </header>

      <Suspense fallback={<FiltersSkeleton />}>
        <BlogFilters searchParams={searchParams} />
      </Suspense>

      <Suspense fallback={<PostGridSkeleton />}>
        <BlogResults searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function readFilters(searchParams: PageProps<"/blog">["searchParams"]): Promise<Filters> {
  const sp = await searchParams;
  const page = Math.max(1, Number(first(sp.page)) || 1);
  return { page, tag: first(sp.tag), q: first(sp.q) };
}

async function BlogFilters({ searchParams }: { searchParams: PageProps<"/blog">["searchParams"] }) {
  const [filters, tags] = await Promise.all([readFilters(searchParams), getTags()]);

  return (
    <div className="mb-10 space-y-5">
      <form action="/blog" className="mx-auto flex max-w-xl gap-2">
        {filters.tag && <input type="hidden" name="tag" value={filters.tag} />}
        <input
          type="search"
          name="q"
          defaultValue={filters.q}
          placeholder="جستجو در نوشته‌ها…"
          className="h-12 flex-1 rounded-full border border-line bg-white px-5 outline-none transition focus:border-brand-400 focus:ring-4 focus:ring-brand-100"
        />
        <button className="h-12 rounded-full bg-brand-600 px-6 font-bold text-white transition hover:bg-brand-700">
          جستجو
        </button>
      </form>

      {tags.length > 0 && (
        <div className="flex flex-wrap justify-center gap-2">
          <TagLink href={buildHref({ page: 1, q: filters.q })} active={!filters.tag}>
            همه
          </TagLink>
          {tags.map((tag) => (
            <TagLink
              key={tag.name}
              href={buildHref({ page: 1, tag: tag.name, q: filters.q })}
              active={filters.tag === tag.name}
            >
              {tag.name}
              <span className="text-xs opacity-60">{faNumber(tag.count)}</span>
            </TagLink>
          ))}
        </div>
      )}
    </div>
  );
}

function TagLink({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm transition ${
        active ? "bg-brand-600 text-white" : "bg-white text-ink ring-1 ring-line hover:ring-brand-300"
      }`}
    >
      {children}
    </Link>
  );
}

async function BlogResults({ searchParams }: { searchParams: PageProps<"/blog">["searchParams"] }) {
  const filters = await readFilters(searchParams);
  const result = await getPosts({ page: filters.page, pageSize: 9, tag: filters.tag, q: filters.q });

  if (result.items.length === 0) {
    return (
      <div className="rounded-3xl bg-white p-12 text-center">
        <p className="text-muted">نوشته‌ای با این مشخصات پیدا نشد.</p>
        {(filters.q || filters.tag) && (
          <Link href="/blog" className="mt-4 inline-block font-bold text-brand-700">
            نمایش همه نوشته‌ها
          </Link>
        )}
      </div>
    );
  }

  return (
    <>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {result.items.map((post) => (
          <PostCard key={post.id} post={post} />
        ))}
      </div>
      <Pagination
        page={result.page}
        totalPages={result.totalPages}
        buildHref={(page) => buildHref({ ...filters, page })}
      />
    </>
  );
}

function FiltersSkeleton() {
  return (
    <div className="mb-10 space-y-5">
      <div className="mx-auto h-12 max-w-xl animate-pulse rounded-full bg-white" />
      <div className="mx-auto h-8 max-w-md animate-pulse rounded-full bg-white" />
    </div>
  );
}
