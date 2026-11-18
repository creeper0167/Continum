import Link from "next/link";
import { formatDate, readingTime } from "@/lib/format";
import type { PostSummary } from "@/lib/types";

export function PostCard({ post }: { post: PostSummary }) {
  const href = `/blog/${encodeURIComponent(post.slug)}`;

  return (
    <article className="group flex flex-col overflow-hidden rounded-3xl border border-line bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl hover:shadow-brand-900/5">
      <Link href={href} className="relative block aspect-[16/9] overflow-hidden bg-gradient-to-br from-brand-100 via-white to-accent-100">
        {post.coverImageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={post.coverImageUrl}
            alt=""
            loading="lazy"
            className="size-full object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <span className="absolute inset-0 grid place-items-center text-5xl font-black text-brand-300/70">
            {post.title.charAt(0)}
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col gap-3 p-6">
        {post.tags.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {post.tags.slice(0, 3).map((tag) => (
              <Link
                key={tag}
                href={`/blog?tag=${encodeURIComponent(tag)}`}
                className="rounded-full bg-brand-50 px-3 py-1 text-xs font-medium text-brand-700 hover:bg-brand-100"
              >
                {tag}
              </Link>
            ))}
          </div>
        )}

        <h3 className="text-lg font-bold leading-8">
          <Link href={href} className="hover:text-brand-700">
            {post.title}
          </Link>
        </h3>

        <p className="line-clamp-3 text-sm leading-7 text-muted">{post.excerpt}</p>

        <div className="mt-auto flex items-center justify-between pt-3 text-xs text-muted">
          <time dateTime={post.publishedAt ?? undefined}>{formatDate(post.publishedAt)}</time>
          <span>{readingTime(post.readingTimeMinutes)}</span>
        </div>
      </div>
    </article>
  );
}

export function PostCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-3xl border border-line bg-white">
      <div className="aspect-[16/9] animate-pulse bg-brand-50" />
      <div className="space-y-3 p-6">
        <div className="h-4 w-1/4 animate-pulse rounded bg-brand-50" />
        <div className="h-5 w-3/4 animate-pulse rounded bg-brand-50" />
        <div className="h-4 w-full animate-pulse rounded bg-brand-50" />
        <div className="h-4 w-2/3 animate-pulse rounded bg-brand-50" />
      </div>
    </div>
  );
}

export function PostGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }, (_, i) => (
        <PostCardSkeleton key={i} />
      ))}
    </div>
  );
}
