"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { addComment, deleteComment } from "@/app/(site)/feed/actions";
import { inputClass, SubmitButton } from "@/components/admin/ui";
import { TherapistAvatar } from "@/components/therapists/TherapistAvatar";
import { faNumber } from "@/lib/format";
import type { FeedComment, FeedPostDetail, UserRole } from "@/lib/types";
import { PostCard } from "./PostCard";
import { RichText } from "./RichText";

export function PostDetail({ detail: { post, comments, canComment }, viewerRole }: { detail: FeedPostDetail; viewerRole: UserRole }) {
  return (
    <div className="space-y-4">
      <PostCard post={post} viewerRole={viewerRole} full />

      <section id="comments" className="scroll-mt-24 rounded-3xl bg-white p-5 ring-1 ring-line sm:p-6">
        <h2 className="font-extrabold">
          دیدگاه درمانگران {comments.length > 0 && <span className="text-muted">({faNumber(comments.length)})</span>}
        </h2>
        {canComment ? (
          <CommentForm postId={post.id} />
        ) : viewerRole === "therapist" ? (
          <p className="mt-2 text-sm leading-7 text-muted">پس از فعال شدن پروفایلتان می‌توانید دیدگاه بنویسید.</p>
        ) : (
          <p className="mt-2 text-sm leading-7 text-muted">
            برای حفظ حریم خصوصی مراجعان، فقط درمانگران دیدگاه می‌نویسند. اگر سؤالی دارید، در جلسه با درمانگر مطرح کنید.
          </p>
        )}

        {comments.length === 0 ? (
          <p className="mt-5 text-sm text-muted">هنوز دیدگاهی نوشته نشده است.</p>
        ) : (
          <ul className="mt-5 space-y-5">
            {comments.map((c) => (
              <Comment key={c.id} comment={c} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function CommentForm({ postId }: { postId: number }) {
  const [text, setText] = useState("");
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setError(undefined);
    startTransition(async () => {
      const result = await addComment(postId, text);
      if (result.error) setError(result.error);
      else setText("");
    });
  };

  return (
    <form onSubmit={submit} className="mt-4 space-y-2">
      <div className="flex items-end gap-2">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={1}
          maxLength={1000}
          aria-label="متن دیدگاه"
          placeholder="دیدگاه حرفه‌ای خود را بنویسید…"
          className={`${inputClass} field-sizing-content resize-none leading-7`}
        />
        <SubmitButton pending={pending} disabled={pending || !text.trim()}>
          ارسال
        </SubmitButton>
      </div>
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
    </form>
  );
}

function Comment({ comment: { id, author, text, ago, canDelete } }: { comment: FeedComment }) {
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const href = `/therapists/${encodeURIComponent(author.slug)}`;

  const remove = () => {
    if (!window.confirm("این دیدگاه حذف شود؟")) return;
    startTransition(async () => setError((await deleteComment(id)).error));
  };

  return (
    <li className={`flex gap-3 ${pending ? "opacity-50" : ""}`}>
      <Link href={href} tabIndex={-1} aria-hidden>
        <TherapistAvatar name={author.fullName} photoUrl={author.photoUrl} accent={author.accent} className="size-10 text-sm" />
      </Link>
      <div className="min-w-0 flex-1 rounded-2xl bg-surface px-4 py-3">
        <div className="flex items-baseline gap-2">
          <Link href={href} className="truncate text-sm font-bold hover:text-brand-700">
            {author.fullName}
          </Link>
          <span className="shrink-0 text-xs text-muted">{ago}</span>
          {canDelete && (
            <button type="button" onClick={remove} disabled={pending} className="ms-auto shrink-0 text-xs text-muted hover:text-red-600">
              حذف
            </button>
          )}
        </div>
        <p className="mt-1 whitespace-pre-line break-words text-sm leading-7">
          <RichText text={text} />
        </p>
        {error && (
          <p role="alert" className="mt-1 text-xs text-red-600">
            {error}
          </p>
        )}
      </div>
    </li>
  );
}
