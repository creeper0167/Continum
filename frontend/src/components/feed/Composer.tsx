"use client";

import { useRef, useState, useTransition } from "react";
import { createPost } from "@/app/(site)/feed/actions";
import { SubmitButton } from "@/components/admin/ui";
import { TherapistAvatar } from "@/components/therapists/TherapistAvatar";
import { faNumber } from "@/lib/format";
import type { FeedAuthor } from "@/lib/types";
import { uploadImage } from "@/lib/upload-client";

// Same limits as the API.
const MAX_TEXT = 3000;
const MAX_IMAGES = 4;

export function Composer({ me }: { me: FeedAuthor }) {
  const [text, setText] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [error, setError] = useState<string>();
  const [uploading, startUpload] = useTransition();
  const [posting, startPosting] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);

  const addImages = (files: File[]) => {
    setError(files.length > MAX_IMAGES - images.length ? `حداکثر ${faNumber(MAX_IMAGES)} تصویر برای هر پست مجاز است.` : undefined);
    startUpload(async () => {
      for (const file of files.slice(0, MAX_IMAGES - images.length)) {
        try {
          const url = await uploadImage(file, "/api/panel/upload");
          setImages((current) => [...current, url]);
        } catch (e) {
          setError(e instanceof Error ? e.message : "آپلود ناموفق بود.");
        }
      }
    });
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setError(undefined);
    startPosting(async () => {
      const result = await createPost(text, images);
      if (result.error) {
        setError(result.error);
        return;
      }
      setText("");
      setImages([]);
    });
  };

  return (
    <form onSubmit={submit} className="rounded-3xl bg-white p-5 ring-1 ring-line sm:p-6">
      <div className="flex gap-3">
        <TherapistAvatar name={me.fullName} photoUrl={me.photoUrl} accent={me.accent} className="size-12 text-base" />
        <label className="min-w-0 flex-1">
          <span className="sr-only">متن پست</span>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={MAX_TEXT}
            placeholder="تجربه، نکته یا تمرینی که به دیگران کمک می‌کند بنویسید… با # موضوع را مشخص کنید"
            className="field-sizing-content min-h-20 w-full resize-none bg-transparent py-2 leading-8 outline-none placeholder:text-muted/60"
          />
        </label>
      </div>

      {images.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2">
          {images.map((src, i) => (
            <li key={src} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt={`تصویر ${faNumber(i + 1)}`} className="size-20 rounded-xl object-cover ring-1 ring-line" />
              <button
                type="button"
                onClick={() => setImages((s) => s.filter((x) => x !== src))}
                aria-label={`حذف تصویر ${faNumber(i + 1)}`}
                className="absolute -end-2 -top-2 grid size-6 place-items-center rounded-full bg-ink text-sm text-white"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}

      {error && (
        <p role="alert" className="mt-3 text-sm text-red-600">
          {error}
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-line pt-3">
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          multiple
          hidden
          onChange={(e) => {
            addImages([...(e.target.files ?? [])]);
            e.target.value = "";
          }}
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={uploading || images.length >= MAX_IMAGES}
          className="rounded-full px-3 py-2 text-sm text-muted transition hover:bg-brand-50 hover:text-brand-700 disabled:opacity-50"
        >
          <span aria-hidden>🖼️</span> {uploading ? "در حال آپلود…" : "افزودن تصویر"}
        </button>
        <p className="text-xs text-muted">از مراجعان نام یا نشانه‌ای ننویسید.</p>
        <div className="ms-auto flex items-center gap-3">
          {text.length > MAX_TEXT - 300 && <span className="text-xs text-muted">{faNumber(MAX_TEXT - text.length)}</span>}
          <SubmitButton pending={posting} disabled={posting || uploading || (!text.trim() && images.length === 0)}>
            انتشار
          </SubmitButton>
        </div>
      </div>
    </form>
  );
}
