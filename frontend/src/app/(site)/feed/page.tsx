import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Composer } from "@/components/feed/Composer";
import { FeedList } from "@/components/feed/FeedList";
import { PostCardSkeleton } from "@/components/feed/PostCard";
import { MeCard, Suggestions, TopicChips, Topics } from "@/components/feed/Sidebar";
import { ApprovalNotice } from "@/components/panel/ApprovalNotice";
import { EmptyState } from "@/components/panel/ui";
import { ApiError } from "@/lib/api";
import { getFeed, getFeedSidebar } from "@/lib/feed";
import { orError } from "@/lib/user-api";
import { getUserSession } from "@/lib/user-session";

export const metadata: Metadata = { title: "فید", robots: { index: false } };

type Props = PageProps<"/feed">;

export default function FeedPage({ searchParams }: Props) {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-8">
      <h1 className="sr-only">فید درمانگران</h1>
      <Suspense
        fallback={
          <div className="mx-auto max-w-2xl space-y-4">
            {Array.from({ length: 3 }, (_, i) => (
              <PostCardSkeleton key={i} />
            ))}
          </div>
        }
      >
        <Feed searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Feed({ searchParams }: { searchParams: Props["searchParams"] }) {
  const sp = await searchParams;
  const tag = typeof sp.tag === "string" ? sp.tag.trim() || undefined : undefined;
  const following = !tag && sp.tab === "following";
  const query = { following, tag };

  const [session, page, sidebar] = await Promise.all([getUserSession(), orError(getFeed(query)), orError(getFeedSidebar())]);
  const failed = page instanceof ApiError ? page : sidebar instanceof ApiError ? sidebar : null;
  if (failed || page instanceof ApiError || sidebar instanceof ApiError) {
    return <p className="rounded-2xl bg-red-50 p-6 text-red-700">{failed?.message}</p>;
  }

  const { me, suggestions, topics } = sidebar;
  const suggestionsTitle = me.therapist ? "همکارانی که شاید بشناسید" : "درمانگران پیشنهادی";

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_18rem] xl:grid-cols-[15rem_minmax(0,1fr)_18rem]">
      <aside className="sticky top-24 hidden xl:block">
        <MeCard me={me} />
      </aside>

      <div className="min-w-0 space-y-4">
        {me.therapist && !tag && me.canPost && <Composer me={me.therapist} />}
        {me.approval && !tag && !me.canPost && <ApprovalNotice approval={me.approval} inFeed />}

        {tag ? (
          <div className="flex items-center justify-between gap-3 rounded-2xl bg-white px-5 py-3 ring-1 ring-line">
            <p className="truncate font-extrabold">#{tag}</p>
            <Link href="/feed" className="shrink-0 text-sm text-brand-700 hover:underline">
              همه پست‌ها
            </Link>
          </div>
        ) : (
          <nav aria-label="نمایش پست‌ها" className="grid grid-cols-2 gap-1 rounded-2xl bg-white p-1 ring-1 ring-line">
            <Tab href="/feed" active={!following}>
              همه درمانگران
            </Tab>
            <Tab href="/feed?tab=following" active={following}>
              دنبال‌شده‌ها
            </Tab>
          </nav>
        )}

        {topics.length > 0 && (
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] lg:hidden">
            <TopicChips topics={topics} active={tag} />
          </div>
        )}

        <FeedList
          key={`${session?.role}-${session?.id}:${following}:${tag ?? ""}`}
          firstPage={page}
          query={query}
          viewerRole={me.therapist ? "therapist" : "client"}
          empty={
            <div className="rounded-3xl bg-white p-4 ring-1 ring-line">
              {following ? (
                <EmptyState icon="🌱" title="هنوز پستی اینجا نیست">
                  درمانگرانی را که نوشته‌هایشان را می‌پسندید دنبال کنید تا پست‌هایشان اینجا بیاید.
                </EmptyState>
              ) : (
                <EmptyState icon="📝" title={tag ? "پستی با این موضوع پیدا نشد" : "هنوز پستی منتشر نشده است"} />
              )}
            </div>
          }
        />
      </div>

      <aside className="space-y-4 lg:sticky lg:top-24">
        <Suggestions items={suggestions} title={suggestionsTitle} />
        <div className="hidden lg:block">
          <Topics topics={topics} active={tag} />
        </div>
      </aside>
    </div>
  );
}

function Tab({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`rounded-xl py-2.5 text-center text-sm transition ${active ? "bg-brand-50 font-bold text-brand-700" : "text-muted hover:text-ink"}`}
    >
      {children}
    </Link>
  );
}
