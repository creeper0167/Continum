import Link from "next/link";
import { Suspense } from "react";
import { deletePost, togglePublish } from "@/app/admin/actions";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { Pagination } from "@/components/blog/Pagination";
import { listAdminPosts } from "@/lib/admin-api";
import { ApiError } from "@/lib/api";
import { faNumber, formatDate } from "@/lib/format";

type SearchParams = PageProps<"/admin">["searchParams"];

function first(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value)?.trim() || undefined;
}

const statusFilters = [
  { value: undefined, label: "همه" },
  { value: "published", label: "منتشرشده" },
  { value: "draft", label: "پیش‌نویس" },
];

export default function AdminPostsPage({ searchParams }: PageProps<"/admin">) {
  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold">نوشته‌ها</h1>
          <p className="mt-1 text-sm text-muted">مدیریت نوشته‌های وبلاگ</p>
        </div>
        <Link
          href="/admin/posts/new"
          className="rounded-xl bg-brand-600 px-5 py-2.5 font-bold text-white shadow-lg shadow-brand-600/20 transition hover:bg-brand-700"
        >
          + نوشته جدید
        </Link>
      </div>

      <Suspense fallback={<TableSkeleton />}>
        <PostsTable searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function PostsTable({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const page = Math.max(1, Number(first(sp.page)) || 1);
  const q = first(sp.q);
  const status = first(sp.status);
  const saved = first(sp.saved);
  const deleted = first(sp.deleted);

  const href = (overrides: { page?: number; status?: string; q?: string }) => {
    const params = new URLSearchParams();
    const next = { page, q, status, ...overrides };
    if (next.q) params.set("q", next.q);
    if (next.status) params.set("status", next.status);
    if (next.page && next.page > 1) params.set("page", String(next.page));
    const query = params.toString();
    return query ? `/admin?${query}` : "/admin";
  };

  let result;
  try {
    result = await listAdminPosts({ page, q, status });
  } catch (error) {
    if (error instanceof ApiError) {
      return <p className="rounded-2xl bg-red-50 p-6 text-red-700">{error.message}</p>;
    }
    throw error;
  }

  return (
    <>
      {(saved || deleted) && (
        <p role="status" className="mb-4 rounded-2xl bg-brand-50 px-4 py-3 text-sm text-brand-800 ring-1 ring-brand-100">
          {saved ? "نوشته با موفقیت ذخیره شد." : "نوشته حذف شد."}
        </p>
      )}

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1 rounded-xl bg-white p-1 ring-1 ring-line">
          {statusFilters.map((filter) => (
            <Link
              key={filter.label}
              href={href({ status: filter.value, page: 1 })}
              className={`rounded-lg px-4 py-1.5 text-sm transition ${
                status === filter.value ? "bg-brand-600 text-white" : "text-muted hover:text-ink"
              }`}
            >
              {filter.label}
            </Link>
          ))}
        </div>

        <form action="/admin" className="flex gap-2">
          {status && <input type="hidden" name="status" value={status} />}
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="جستجوی عنوان…"
            className="h-10 w-56 rounded-xl border border-line bg-white px-4 text-sm outline-none focus:border-brand-400 focus:ring-4 focus:ring-brand-100"
          />
          <button className="h-10 rounded-xl bg-white px-4 text-sm ring-1 ring-line hover:ring-brand-300">جستجو</button>
        </form>
      </div>

      <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-line">
        {result.items.length === 0 ? (
          <div className="p-12 text-center text-muted">
            نوشته‌ای پیدا نشد.{" "}
            <Link href="/admin/posts/new" className="font-bold text-brand-700">
              اولین نوشته را بسازید
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-surface text-muted">
                <tr>
                  <th className="px-5 py-3 text-start font-medium">عنوان</th>
                  <th className="px-5 py-3 text-start font-medium">وضعیت</th>
                  <th className="px-5 py-3 text-start font-medium">آخرین ویرایش</th>
                  <th className="px-5 py-3 text-start font-medium">تاریخ انتشار</th>
                  <th className="px-5 py-3 text-end font-medium">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {result.items.map((post) => (
                  <tr key={post.id} className="transition hover:bg-surface/60">
                    <td className="max-w-xs px-5 py-4">
                      <Link href={`/admin/posts/${post.id}/edit`} className="font-bold hover:text-brand-700">
                        {post.title}
                      </Link>
                      {post.tags.length > 0 && (
                        <p className="mt-1 truncate text-xs text-muted">{post.tags.join("، ")}</p>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                          post.isPublished ? "bg-brand-50 text-brand-700" : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {post.isPublished ? "منتشرشده" : "پیش‌نویس"}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-muted">{formatDate(post.updatedAt, true)}</td>
                    <td className="whitespace-nowrap px-5 py-4 text-muted">{formatDate(post.publishedAt, true)}</td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-1 whitespace-nowrap">
                        {post.isPublished && (
                          <Link
                            href={`/blog/${encodeURIComponent(post.slug)}`}
                            target="_blank"
                            className="rounded-lg px-2.5 py-1.5 text-muted hover:bg-brand-50 hover:text-brand-700"
                          >
                            مشاهده
                          </Link>
                        )}
                        <Link
                          href={`/admin/posts/${post.id}/edit`}
                          className="rounded-lg px-2.5 py-1.5 text-muted hover:bg-brand-50 hover:text-brand-700"
                        >
                          ویرایش
                        </Link>
                        <form action={togglePublish.bind(null, post.id)}>
                          <button className="rounded-lg px-2.5 py-1.5 text-muted hover:bg-brand-50 hover:text-brand-700">
                            {post.isPublished ? "لغو انتشار" : "انتشار"}
                          </button>
                        </form>
                        <ConfirmButton
                          action={deletePost.bind(null, post.id)}
                          message={`نوشته «${post.title}» برای همیشه حذف شود؟`}
                        >
                          حذف
                        </ConfirmButton>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="mt-4 text-sm text-muted">{faNumber(result.totalCount)} نوشته</p>
      <Pagination page={result.page} totalPages={result.totalPages} buildHref={(p) => href({ page: p })} />
    </>
  );
}

function TableSkeleton() {
  return (
    <div className="space-y-3 rounded-2xl bg-white p-6 ring-1 ring-line">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="h-8 animate-pulse rounded bg-brand-50" />
      ))}
    </div>
  );
}
