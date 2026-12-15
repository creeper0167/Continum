import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { removeFeedComment, removeFeedPost } from "@/app/admin/actions";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { Pagination } from "@/components/blog/Pagination";
import { PanelSkeleton } from "@/components/panel/ui";
import { listAdminFeed } from "@/lib/admin-api";
import { ApiError } from "@/lib/api";
import { faNumber, formatDate } from "@/lib/format";
import { orError } from "@/lib/user-api";

export const metadata: Metadata = { title: "پست‌های فید" };

type Props = PageProps<"/admin/feed">;

export default function AdminFeedPage({ searchParams }: Props) {
  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="text-2xl font-extrabold">پست‌های فید</h1>
      <p className="mt-1 mb-6 text-sm text-muted">پست‌ها و دیدگاه‌های درمانگران را بررسی و موارد نامناسب را حذف کنید</p>
      <Suspense fallback={<PanelSkeleton />}>
        <Posts searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Posts({ searchParams }: { searchParams: Props["searchParams"] }) {
  const result = await orError(listAdminFeed(Math.max(1, Number((await searchParams).page) || 1)));
  if (result instanceof ApiError) return <p className="rounded-2xl bg-red-50 p-6 text-red-700">{result.message}</p>;
  if (result.items.length === 0) return <p className="rounded-2xl bg-white p-12 text-center text-muted ring-1 ring-line">هنوز پستی منتشر نشده است.</p>;

  return (
    <>
      <ul className="space-y-4">
        {result.items.map((post) => (
          <li key={post.id} className="rounded-2xl bg-white p-5 text-sm ring-1 ring-line">
            <div className="flex items-center justify-between gap-3">
              <p className="min-w-0 truncate">
                <Link href={`/admin/therapists/${post.author.id}/edit`} className="font-bold hover:text-brand-700">
                  {post.author.fullName}
                </Link>
                <span className="text-muted">
                  {" "}
                  · {formatDate(post.createdAt)} · {faNumber(post.likeCount)} پسند
                </span>
              </p>
              <ConfirmButton action={removeFeedPost.bind(null, post.id)} message={`پست ${post.author.fullName} برای همیشه حذف شود؟`}>
                حذف پست
              </ConfirmButton>
            </div>

            {post.text && <p className="mt-3 whitespace-pre-line break-words leading-7">{post.text}</p>}
            {post.images.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {post.images.map((src) => (
                  <a key={src} href={src} target="_blank" rel="noopener">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt="تصویر پست" loading="lazy" className="size-24 rounded-xl object-cover ring-1 ring-line" />
                  </a>
                ))}
              </div>
            )}

            {post.comments.length > 0 && (
              <ul className="mt-4 divide-y divide-line rounded-xl bg-surface px-4">
                {post.comments.map((c) => (
                  <li key={c.id} className="flex items-start justify-between gap-3 py-3">
                    <p className="min-w-0 break-words leading-7">
                      <span className="font-bold">{c.authorName}:</span> {c.text}
                    </p>
                    <ConfirmButton action={removeFeedComment.bind(null, c.id)} message={`دیدگاه ${c.authorName} برای همیشه حذف شود؟`}>
                      حذف
                    </ConfirmButton>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
      <Pagination page={result.page} totalPages={result.totalPages} buildHref={(p) => `/admin/feed?page=${p}`} />
    </>
  );
}
