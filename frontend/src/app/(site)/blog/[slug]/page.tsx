import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Markdown } from "@/components/blog/Markdown";
import { getPost, getPostSlugs } from "@/lib/blog";
import { formatDate, readingTime } from "@/lib/format";

type Props = PageProps<"/blog/[slug]">;

function decodeSlug(raw: string) {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

export async function generateStaticParams() {
  const slugs = await getPostSlugs();
  // Cache Components requires at least one entry; unknown slugs render on demand.
  return slugs.length > 0 ? slugs.map((slug) => ({ slug })) : [{ slug: "placeholder" }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await getPost(decodeSlug((await params).slug));
  if (!post) return { title: "نوشته پیدا نشد" };

  return {
    title: post.title,
    description: post.excerpt,
    openGraph: {
      type: "article",
      title: post.title,
      description: post.excerpt,
      publishedTime: post.publishedAt ?? undefined,
      images: post.coverImageUrl ? [post.coverImageUrl] : undefined,
    },
  };
}

export default function PostPage({ params }: Props) {
  return (
    <Suspense fallback={<ArticleSkeleton />}>
      <Article params={params} />
    </Suspense>
  );
}

async function Article({ params }: { params: Props["params"] }) {
  const post = await getPost(decodeSlug((await params).slug));
  if (!post) notFound();

  return (
    <article className="pb-10">
      <header className="relative overflow-hidden bg-gradient-to-b from-brand-50 to-surface">
        <div className="mx-auto max-w-3xl px-4 pt-14 pb-10">
          <nav className="mb-6 text-sm text-muted">
            <Link href="/blog" className="hover:text-brand-700">
              وبلاگ
            </Link>
            <span className="mx-2">/</span>
            <span className="text-ink">{post.title}</span>
          </nav>

          {post.tags.length > 0 && (
            <div className="mb-4 flex flex-wrap gap-2">
              {post.tags.map((tag) => (
                <Link
                  key={tag}
                  href={`/blog?tag=${encodeURIComponent(tag)}`}
                  className="rounded-full bg-white px-3 py-1 text-xs font-medium text-brand-700 ring-1 ring-brand-100 hover:bg-brand-50"
                >
                  {tag}
                </Link>
              ))}
            </div>
          )}

          <h1 className="text-3xl font-black leading-[1.6] sm:text-4xl sm:leading-[1.5]">{post.title}</h1>

          <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted">
            {post.authorName && <span className="font-medium text-ink">{post.authorName}</span>}
            <time dateTime={post.publishedAt ?? undefined}>{formatDate(post.publishedAt)}</time>
            <span>{readingTime(post.readingTimeMinutes)}</span>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-3xl px-4">
        {post.coverImageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={post.coverImageUrl}
            alt=""
            className="mb-10 aspect-[16/9] w-full rounded-3xl object-cover shadow-lg shadow-brand-900/5"
          />
        )}

        <Markdown content={post.content} />

        <div className="mt-16 border-t border-line pt-8">
          <Link href="/blog" className="font-bold text-brand-700 hover:text-brand-800">
            → بازگشت به وبلاگ
          </Link>
        </div>
      </div>
    </article>
  );
}

function ArticleSkeleton() {
  return (
    <div className="mx-auto max-w-3xl space-y-5 px-4 py-14">
      <div className="h-4 w-32 animate-pulse rounded bg-brand-50" />
      <div className="h-10 w-3/4 animate-pulse rounded bg-brand-50" />
      <div className="h-4 w-48 animate-pulse rounded bg-brand-50" />
      <div className="aspect-[16/9] w-full animate-pulse rounded-3xl bg-brand-50" />
      <div className="space-y-3">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="h-4 w-full animate-pulse rounded bg-brand-50" />
        ))}
      </div>
    </div>
  );
}
