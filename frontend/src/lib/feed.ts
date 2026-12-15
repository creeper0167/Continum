import "server-only";
import { connection } from "next/server";
import { cache } from "react";
import { API_URL } from "./api";
import { timeAgo } from "./format";
import type {
  Connections,
  FeedComment,
  FeedPage,
  FeedPost,
  FeedPostDetail,
  FeedQuery,
  FeedSidebar,
  TherapistSocial,
} from "./types";
import { userFetch } from "./user-api";
import { getUserToken } from "./user-session";

/** Feed data depends on who is looking (likes, follows), so none of it is cached between requests. */

// Needs `await connection()` first: prefetching must not freeze the current time into the page.
const withAgo = <T extends FeedPost | FeedComment>(item: T): T => ({ ...item, ago: timeAgo(item.createdAt) });

export async function getFeed(query: FeedQuery, before?: number): Promise<FeedPage> {
  const search = new URLSearchParams();
  if (query.following) search.set("following", "true");
  if (query.tag) search.set("tag", query.tag);
  if (query.therapist) search.set("therapist", query.therapist);
  if (before) search.set("before", String(before));
  await connection();
  const page = await userFetch<FeedPage>(`/api/feed?${search}`);
  return { ...page, items: page.items.map(withAgo) };
}

export async function getFeedPost(id: number): Promise<FeedPostDetail> {
  await connection();
  const { post, comments, canComment } = await userFetch<FeedPostDetail>(`/api/feed/${id}`);
  return { post: withAgo(post), comments: comments.map(withAgo), canComment };
}

export const getFeedSidebar = cache(() => userFetch<FeedSidebar>("/api/feed/sidebar"));

export const getConnections = () => userFetch<Connections>("/api/follows");

/** Follower and post counts of a public profile; works for visitors too. Null when the API can't answer. */
export const getTherapistSocial = cache(async (slug: string): Promise<TherapistSocial | null> => {
  const token = await getUserToken();
  try {
    const res = await fetch(`${API_URL}/api/therapists/${encodeURIComponent(slug)}/social`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      cache: "no-store",
    });
    return res.ok ? ((await res.json()) as TherapistSocial) : null;
  } catch {
    return null;
  }
});
