"use server";

import { refresh } from "next/cache";
import { ApiError } from "@/lib/api";
import { getFeed } from "@/lib/feed";
import type { FeedPage, FeedQuery } from "@/lib/types";
import { userFetch } from "@/lib/user-api";

export type ActionResult = { error?: string };

/** Runs an API call and turns its error into a message for the form or button that asked for it. */
async function attempt(call: () => Promise<unknown>): Promise<ActionResult> {
  try {
    await call();
    return {};
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    return { error: Object.values(error.fieldErrors ?? {}).flat()[0] ?? error.message };
  }
}

export async function loadMorePosts(query: FeedQuery, before: number): Promise<FeedPage | { error: string }> {
  try {
    return await getFeed(query, before);
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    return { error: error.message };
  }
}

export async function createPost(text: string, images: string[]): Promise<ActionResult> {
  const result = await attempt(() => userFetch("/api/feed", { method: "POST", body: JSON.stringify({ text, images }) }));
  if (!result.error) refresh();
  return result;
}

export async function deletePost(id: number, refreshPage: boolean): Promise<ActionResult> {
  const result = await attempt(() => userFetch(`/api/feed/${Number(id)}`, { method: "DELETE" }));
  if (!result.error && refreshPage) refresh();
  return result;
}

export async function setLiked(id: number, liked: boolean): Promise<ActionResult> {
  return attempt(() => userFetch(`/api/feed/${Number(id)}/like`, { method: liked ? "PUT" : "DELETE" }));
}

/** Refreshes the page too: follower counts and suggestions change with it. */
export async function setFollowing(therapistId: number, following: boolean): Promise<ActionResult> {
  const result = await attempt(() =>
    userFetch(`/api/follows/${Number(therapistId)}`, { method: following ? "PUT" : "DELETE" }),
  );
  if (!result.error) refresh();
  return result;
}

export async function addComment(postId: number, text: string): Promise<ActionResult> {
  const result = await attempt(() =>
    userFetch(`/api/feed/${Number(postId)}/comments`, { method: "POST", body: JSON.stringify({ text }) }),
  );
  if (!result.error) refresh();
  return result;
}

export async function deleteComment(id: number): Promise<ActionResult> {
  const result = await attempt(() => userFetch(`/api/feed/comments/${Number(id)}`, { method: "DELETE" }));
  if (!result.error) refresh();
  return result;
}
