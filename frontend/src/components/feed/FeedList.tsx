"use client";

import { useState, useTransition, type ReactNode } from "react";
import { loadMorePosts } from "@/app/(site)/feed/actions";
import type { FeedPage, FeedPost, FeedQuery, UserRole } from "@/lib/types";
import { PostCard } from "./PostCard";
import { useSocial } from "./SocialProvider";

/** Fresh copies win; newest first. */
function merge(fresh: FeedPost[], shown: FeedPost[]) {
  const ids = new Set(fresh.map((p) => p.id));
  return [...fresh, ...shown.filter((p) => !ids.has(p.id))].sort((a, b) => b.id - a.id);
}

/** The first page comes from the server; older pages are added here. Give it a `key` per query. */
export function FeedList({
  firstPage,
  query,
  viewerRole,
  empty,
}: {
  firstPage: FeedPage;
  query: FeedQuery;
  viewerRole: UserRole;
  empty: ReactNode;
}) {
  const { deleted } = useSocial();
  const [latest, setLatest] = useState(firstPage);
  const [posts, setPosts] = useState(firstPage.items);
  const [cursor, setCursor] = useState(firstPage.nextBefore);
  const [error, setError] = useState<string>();
  const [loading, startLoading] = useTransition();

  // After a post or a follow the server sends a new first page: add it to what is already on screen,
  // or start over when so much was published in between that posts would be missing.
  if (latest !== firstPage) {
    setLatest(firstPage);
    const oldest = firstPage.items.at(-1);
    if (oldest && posts.length > 0 && oldest.id > posts[0].id) {
      setPosts(firstPage.items);
      setCursor(firstPage.nextBefore);
    } else {
      setPosts(merge(firstPage.items, posts));
    }
  }

  const loadMore = () => {
    if (!cursor) return;
    setError(undefined);
    startLoading(async () => {
      const page = await loadMorePosts(query, cursor);
      if ("error" in page) {
        setError(page.error);
        return;
      }
      setPosts((shown) => merge(page.items, shown));
      setCursor(page.nextBefore);
    });
  };

  const visible = posts.filter((p) => !deleted.has(p.id));
  if (visible.length === 0 && !cursor) return empty;

  return (
    <div className="space-y-4">
      {visible.map((post) => (
        <PostCard key={post.id} post={post} viewerRole={viewerRole} />
      ))}

      {error && (
        <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}
      {cursor && (
        <button
          type="button"
          onClick={loadMore}
          disabled={loading}
          className="w-full rounded-2xl bg-white py-3 text-sm font-bold text-brand-700 ring-1 ring-line transition hover:ring-brand-300 disabled:opacity-60"
        >
          {loading ? "در حال دریافت…" : "پست‌های قدیمی‌تر"}
        </button>
      )}
    </div>
  );
}
