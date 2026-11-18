import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { API_URL } from "./api";
import type { PagedResult, PostDetail, PostSummary, TagCount } from "./types";

/**
 * Public blog data. Every function is cached on the server and tagged "posts",
 * so admin mutations can refresh them with updateTag("posts").
 * When the API is unreachable the functions return empty results with a short
 * lifetime, so pages still render and recover on their own.
 */

export const POSTS_TAG = "posts";

const emptyPage = (page: number, pageSize: number): PagedResult<PostSummary> => ({
  items: [],
  page,
  pageSize,
  totalCount: 0,
  totalPages: 0,
});

export async function getPosts({
  page = 1,
  pageSize = 9,
  tag,
  q,
}: {
  page?: number;
  pageSize?: number;
  tag?: string;
  q?: string;
} = {}): Promise<PagedResult<PostSummary>> {
  "use cache";
  cacheTag(POSTS_TAG);

  const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
  if (tag) params.set("tag", tag);
  if (q) params.set("q", q);

  try {
    const res = await fetch(`${API_URL}/api/posts?${params}`);
    if (!res.ok) throw new Error(`API ${res.status}`);
    cacheLife("minutes");
    return (await res.json()) as PagedResult<PostSummary>;
  } catch (error) {
    console.error("getPosts failed", error);
    cacheLife("seconds");
    return emptyPage(page, pageSize);
  }
}

export async function getPost(slug: string): Promise<PostDetail | null> {
  "use cache";
  cacheTag(POSTS_TAG, `post:${slug}`);

  try {
    const res = await fetch(`${API_URL}/api/posts/${encodeURIComponent(slug)}`);
    if (res.status === 404) {
      cacheLife("minutes");
      return null;
    }
    if (!res.ok) throw new Error(`API ${res.status}`);
    cacheLife("hours");
    return (await res.json()) as PostDetail;
  } catch (error) {
    console.error("getPost failed", error);
    cacheLife("seconds");
    return null;
  }
}

export async function getPostSlugs(): Promise<string[]> {
  "use cache";
  cacheTag(POSTS_TAG);

  try {
    const res = await fetch(`${API_URL}/api/posts/slugs?take=50`);
    if (!res.ok) throw new Error(`API ${res.status}`);
    cacheLife("minutes");
    return (await res.json()) as string[];
  } catch (error) {
    console.error("getPostSlugs failed", error);
    cacheLife("seconds");
    return [];
  }
}

export async function getTags(): Promise<TagCount[]> {
  "use cache";
  cacheTag(POSTS_TAG);

  try {
    const res = await fetch(`${API_URL}/api/posts/tags`);
    if (!res.ok) throw new Error(`API ${res.status}`);
    cacheLife("minutes");
    return (await res.json()) as TagCount[];
  } catch (error) {
    console.error("getTags failed", error);
    cacheLife("seconds");
    return [];
  }
}
