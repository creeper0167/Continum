"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deletePost, setLiked } from "@/app/(site)/feed/actions";
import { TherapistAvatar } from "@/components/therapists/TherapistAvatar";
import { faNumber } from "@/lib/format";
import type { FeedPost, UserRole } from "@/lib/types";
import { FollowButton } from "./FollowButton";
import { RichText } from "./RichText";
import { useSocial } from "./SocialProvider";

const actionClass = "flex items-center gap-1.5 rounded-full px-3 py-2 text-sm text-muted transition hover:bg-brand-50 hover:text-brand-700";

export function PostCard({
  post,
  viewerRole,
  full = false,
}: {
  post: FeedPost;
  viewerRole: UserRole;
  /** The post's own page: the whole text, no link to itself. */
  full?: boolean;
}) {
  const { author } = post;
  const { follows, markDeleted } = useSocial();
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [deleting, startDelete] = useTransition();

  const profileHref = `/therapists/${encodeURIComponent(author.slug)}`;
  const postHref = `/feed/${post.id}`;
  const long = !full && (post.text.length > 600 || post.text.split("\n").length > 12);
  // Once followed, the button goes away on the next visit; right after a click it stays, so it can be undone.
  const showFollow = !post.mine && (!post.followingAuthor || author.id in follows);

  const remove = () => {
    if (!window.confirm("این پست با همه پسندها و دیدگاه‌هایش حذف شود؟")) return;
    startDelete(async () => {
      // This post's own page is left instead of refreshed, which would flash "not found".
      const result = await deletePost(post.id, !full);
      if (result.error) {
        setError(result.error);
        return;
      }
      markDeleted(post.id);
      if (full) router.replace("/feed");
    });
  };

  return (
    <article className={`rounded-3xl bg-white p-5 ring-1 ring-line sm:p-6 ${deleting ? "opacity-50" : ""}`}>
      <header className="flex items-center gap-3">
        <Link href={profileHref} tabIndex={-1} aria-hidden>
          <TherapistAvatar name={author.fullName} photoUrl={author.photoUrl} accent={author.accent} className="size-12 text-base" />
        </Link>
        <div className="min-w-0 flex-1">
          <Link href={profileHref} className="block truncate font-extrabold hover:text-brand-700">
            {author.fullName}
          </Link>
          <p className="truncate text-xs text-muted">
            {author.title} ·{" "}
            {full ? (
              post.ago
            ) : (
              <Link href={postHref} className="hover:underline">
                {post.ago}
              </Link>
            )}
          </p>
        </div>
        {showFollow && <FollowButton therapistId={author.id} name={author.fullName} initial={post.followingAuthor} />}
        {post.mine && (
          <button type="button" onClick={remove} disabled={deleting} className="rounded-full px-3 py-1.5 text-sm text-muted transition hover:bg-red-50 hover:text-red-600">
            حذف
          </button>
        )}
      </header>

      {post.text && (
        <div className={`mt-4 whitespace-pre-line break-words leading-8 ${long ? "line-clamp-[10]" : ""}`}>
          <RichText text={post.text} />
        </div>
      )}
      {long && (
        <Link href={postHref} className="mt-1 inline-block text-sm font-bold text-brand-700 hover:underline">
          ادامه مطلب
        </Link>
      )}

      {post.images.length > 0 && <PostImages images={post.images} author={author.fullName} />}

      {error && (
        <p role="alert" className="mt-3 text-sm text-red-600">
          {error}
        </p>
      )}

      <footer className="-mx-3 -mb-2 mt-4 flex items-center gap-1 border-t border-line px-1 pt-2">
        <LikeButton post={post} onError={setError} />
        <Link href={`${postHref}#comments`} aria-label={`دیدگاه‌ها: ${faNumber(post.commentCount)}`} className={actionClass}>
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden>
            <path d="M12 4c-5 0-9 3.3-9 7.4 0 2.3 1.3 4.3 3.3 5.7L5.8 21l4-2.4c.7.1 1.4.2 2.2.2 5 0 9-3.3 9-7.4S17 4 12 4Z" />
          </svg>
          {faNumber(post.commentCount)}
        </Link>
        {viewerRole === "client" && (
          <Link
            href={`${profileHref}#booking`}
            className="ms-auto rounded-full px-4 py-2 text-sm font-bold text-brand-700 ring-1 ring-brand-200 transition hover:bg-brand-50"
          >
            رزرو نوبت
          </Link>
        )}
      </footer>
    </article>
  );
}

function LikeButton({ post, onError }: { post: FeedPost; onError: (message?: string) => void }) {
  const { likes, setLike } = useSocial();
  const liked = likes[post.id] ?? post.liked;
  // The fetched count already includes the viewer's like as it was then.
  const count = post.likeCount + Number(liked) - Number(post.liked);
  const [pending, startTransition] = useTransition();

  const toggle = () => {
    const next = !liked;
    onError(undefined);
    setLike(post.id, next);
    startTransition(async () => {
      const { error } = await setLiked(post.id, next);
      if (error) {
        setLike(post.id, !next);
        onError(error);
      }
    });
  };

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending}
      aria-pressed={liked}
      aria-label={`پسندیدن، ${faNumber(count)} پسند`}
      className={`${actionClass} ${liked ? "text-rose-600 hover:bg-rose-50 hover:text-rose-600" : ""}`}
    >
      <svg viewBox="0 0 24 24" className="size-5" fill={liked ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden>
        <path d="M12 20.5S3.5 15.6 3.5 9.6A4.6 4.6 0 0 1 12 7.1a4.6 4.6 0 0 1 8.5 2.5c0 6-8.5 10.9-8.5 10.9Z" />
      </svg>
      {faNumber(count)}
    </button>
  );
}

function PostImages({ images, author }: { images: string[]; author: string }) {
  return (
    <div className={`mt-4 grid gap-1.5 overflow-hidden rounded-2xl ${images.length > 1 ? "grid-cols-2" : ""}`}>
      {images.map((src, i) => (
        <a
          key={src}
          href={src}
          target="_blank"
          rel="noopener"
          className={images.length === 3 && i === 0 ? "col-span-2" : ""}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={`تصویر ${faNumber(i + 1)} از پست ${author}`}
            loading="lazy"
            className={`w-full bg-surface object-cover ${images.length > 1 ? "aspect-square" : "max-h-[32rem]"} ${images.length === 3 && i === 0 ? "aspect-video" : ""}`}
          />
        </a>
      ))}
    </div>
  );
}

export function PostCardSkeleton() {
  return (
    <div className="rounded-3xl bg-white p-6 ring-1 ring-line">
      <div className="flex items-center gap-3">
        <div className="size-12 animate-pulse rounded-full bg-brand-50" />
        <div className="flex-1 space-y-2">
          <div className="h-4 w-1/3 animate-pulse rounded bg-brand-50" />
          <div className="h-3 w-1/4 animate-pulse rounded bg-brand-50" />
        </div>
      </div>
      <div className="mt-5 h-24 animate-pulse rounded-2xl bg-brand-50" />
    </div>
  );
}
