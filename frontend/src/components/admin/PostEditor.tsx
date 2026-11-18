"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { savePost, type FormState } from "@/app/admin/actions";
import { Markdown } from "@/components/blog/Markdown";
import type { AdminPost } from "@/lib/types";
import { uploadImage } from "@/lib/upload-client";
import { TagInput } from "./TagInput";
import { FieldError, inputClass, SubmitButton } from "./ui";

/** Mirrors the API's slug rules so the editor can preview the URL. */
function previewSlug(text: string) {
  return text
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .trim()
    .toLowerCase()
    .replace(/[\s_‌-]+/g, "-")
    .replace(/[^\p{L}\p{N}-]/gu, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

const toolbar = [
  { id: "h2", label: "H2", title: "تیتر" },
  { id: "h3", label: "H3", title: "زیرتیتر" },
  { id: "bold", label: "B", title: "پررنگ" },
  { id: "italic", label: "I", title: "مورب" },
  { id: "link", label: "🔗", title: "پیوند" },
  { id: "quote", label: "❝", title: "نقل‌قول" },
  { id: "ul", label: "•", title: "فهرست" },
  { id: "ol", label: "۱.", title: "فهرست شماره‌دار" },
] as const;

type ToolbarItem = (typeof toolbar)[number];

export function PostEditor({ post }: { post?: AdminPost }) {
  const [state, action, pending] = useActionState<FormState, FormData>(savePost, {});

  const [title, setTitle] = useState(post?.title ?? "");
  const [slug, setSlug] = useState(post?.slug ?? "");
  const [excerpt, setExcerpt] = useState(post?.excerpt ?? "");
  const [content, setContent] = useState(post?.content ?? "");
  const [coverImageUrl, setCoverImageUrl] = useState(post?.coverImageUrl ?? "");
  const [authorName, setAuthorName] = useState(post?.authorName ?? "");
  const [tags, setTags] = useState<string[]>(post?.tags ?? []);
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [uploading, setUploading] = useState<"cover" | "inline" | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const inlineImageRef = useRef<HTMLInputElement>(null);
  const errors = state.fieldErrors ?? {};

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    if (!dirty || pending) return;
    const handler = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty, pending]);

  const touch =
    <T,>(setter: (value: T) => void) =>
    (value: T) => {
      setter(value);
      setDirty(true);
    };

  // ---------- Markdown toolbar ----------
  function wrapSelection(before: string, after = before, placeholder = "متن") {
    const el = textareaRef.current;
    if (!el) return;
    const { selectionStart: start, selectionEnd: end } = el;
    const selected = content.slice(start, end) || placeholder;
    const next = content.slice(0, start) + before + selected + after + content.slice(end);
    touch(setContent)(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + before.length, start + before.length + selected.length);
    });
  }

  function prefixLines(prefix: string | ((index: number) => string)) {
    const el = textareaRef.current;
    if (!el) return;
    const lineStart = content.lastIndexOf("\n", el.selectionStart - 1) + 1;
    const lineEnd = content.indexOf("\n", el.selectionEnd);
    const end = lineEnd === -1 ? content.length : lineEnd;
    const block = content
      .slice(lineStart, end)
      .split("\n")
      .map((line, i) => (typeof prefix === "function" ? prefix(i) : prefix) + line)
      .join("\n");
    touch(setContent)(content.slice(0, lineStart) + block + content.slice(end));
    requestAnimationFrame(() => el.focus());
  }

  function insertAtCursor(text: string) {
    const el = textareaRef.current;
    const pos = el?.selectionStart ?? content.length;
    touch(setContent)(content.slice(0, pos) + text + content.slice(pos));
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(pos + text.length, pos + text.length);
    });
  }

  async function handleUpload(file: File | undefined, target: "cover" | "inline") {
    if (!file) return;
    setUploading(target);
    setUploadError(null);
    try {
      const url = await uploadImage(file);
      if (target === "cover") touch(setCoverImageUrl)(url);
      else insertAtCursor(`\n![توضیح تصویر](${url})\n`);
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : "آپلود ناموفق بود.");
    } finally {
      setUploading(null);
    }
  }

  function runTool(tool: ToolbarItem) {
    switch (tool.id) {
      case "h2": return prefixLines("## ");
      case "h3": return prefixLines("### ");
      case "bold": return wrapSelection("**");
      case "italic": return wrapSelection("_");
      case "link": return wrapSelection("[", "](https://)", "متن پیوند");
      case "quote": return prefixLines("> ");
      case "ul": return prefixLines("- ");
      case "ol": return prefixLines((i) => `${i + 1}. `);
    }
  }

  return (
    <form action={action} onSubmit={() => setDirty(false)} className="grid gap-6 lg:grid-cols-[1fr_20rem]">
      <input type="hidden" name="id" value={post?.id ?? ""} />
      <input type="hidden" name="tags" value={JSON.stringify(tags)} />
      <input type="hidden" name="coverImageUrl" value={coverImageUrl} />

      {/* ---------- Main column ---------- */}
      <div className="min-w-0 space-y-5">
        {state.error && (
          <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">
            {state.error}
          </p>
        )}

        <div className="space-y-1.5">
          <input
            name="title"
            value={title}
            onChange={(e) => touch(setTitle)(e.target.value)}
            placeholder="عنوان نوشته"
            required
            maxLength={200}
            className="w-full rounded-2xl border border-line bg-white px-5 py-4 text-xl font-bold outline-none transition placeholder:text-muted/50 focus:border-brand-400 focus:ring-4 focus:ring-brand-100"
          />
          <FieldError messages={errors.title} />
        </div>

        <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-line focus-within:ring-brand-300">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface/60 px-3 py-2">
            <div className="flex gap-1">
              {(["write", "preview"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTab(t)}
                  className={`rounded-lg px-3 py-1.5 text-sm transition ${
                    tab === t ? "bg-white font-bold text-brand-700 shadow-sm" : "text-muted hover:text-ink"
                  }`}
                >
                  {t === "write" ? "نوشتن" : "پیش‌نمایش"}
                </button>
              ))}
            </div>

            {tab === "write" && (
              <div className="flex flex-wrap gap-0.5">
                {toolbar.map((tool) => (
                  <button
                    key={tool.title}
                    type="button"
                    title={tool.title}
                    aria-label={tool.title}
                    onClick={() => runTool(tool)}
                    className="grid h-8 min-w-8 place-items-center rounded-lg px-2 text-sm font-bold text-muted transition hover:bg-white hover:text-brand-700"
                  >
                    {tool.label}
                  </button>
                ))}
                <button
                  type="button"
                  title="درج تصویر"
                  onClick={() => inlineImageRef.current?.click()}
                  disabled={uploading === "inline"}
                  className="grid h-8 place-items-center rounded-lg px-2 text-sm text-muted transition hover:bg-white hover:text-brand-700 disabled:opacity-50"
                >
                  {uploading === "inline" ? "در حال آپلود…" : "🖼 تصویر"}
                </button>
                <input
                  ref={inlineImageRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="hidden"
                  onChange={(e) => {
                    handleUpload(e.target.files?.[0], "inline");
                    e.target.value = "";
                  }}
                />
              </div>
            )}
          </div>

          {/* The textarea stays mounted (hidden in preview) so its value is always submitted. */}
          <textarea
            ref={textareaRef}
            name="content"
            value={content}
            onChange={(e) => touch(setContent)(e.target.value)}
            placeholder="متن نوشته را اینجا بنویسید… (Markdown پشتیبانی می‌شود)"
            required
            className={`min-h-[28rem] w-full resize-y bg-white px-5 py-4 leading-8 outline-none ${tab === "write" ? "block" : "hidden"}`}
          />
          {tab === "preview" && (
            <div className="min-h-[28rem] px-6 py-5">
              {content.trim() ? <Markdown content={content} /> : <p className="text-muted">چیزی برای نمایش نیست.</p>}
            </div>
          )}
        </div>
        <FieldError messages={errors.content} />
        {uploadError && <p className="text-sm text-red-600">{uploadError}</p>}
      </div>

      {/* ---------- Sidebar ---------- */}
      <aside className="space-y-5">
        <section className="space-y-4 rounded-2xl bg-white p-5 ring-1 ring-line">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted">وضعیت</span>
            <span
              className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                post?.isPublished ? "bg-brand-50 text-brand-700" : "bg-amber-50 text-amber-700"
              }`}
            >
              {post?.isPublished ? "منتشرشده" : "پیش‌نویس"}
            </span>
          </div>
          <div className="grid gap-2">
            <SubmitButton name="intent" value="publish" pending={pending}>
              {post?.isPublished ? "به‌روزرسانی" : "انتشار"}
            </SubmitButton>
            <SubmitButton name="intent" value="draft" variant="secondary" pending={pending}>
              {post?.isPublished ? "بازگردانی به پیش‌نویس" : "ذخیره پیش‌نویس"}
            </SubmitButton>
          </div>
          <Link href="/admin" className="block text-center text-sm text-muted hover:text-ink">
            انصراف
          </Link>
        </section>

        <section className="space-y-3 rounded-2xl bg-white p-5 ring-1 ring-line">
          <h2 className="text-sm font-bold">تصویر شاخص</h2>
          {coverImageUrl ? (
            <div className="space-y-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={coverImageUrl} alt="" className="aspect-[16/9] w-full rounded-xl object-cover" />
              <button
                type="button"
                onClick={() => touch(setCoverImageUrl)("")}
                className="text-sm text-red-600 hover:underline"
              >
                حذف تصویر
              </button>
            </div>
          ) : (
            <label className="grid aspect-[16/9] cursor-pointer place-items-center rounded-xl border-2 border-dashed border-line text-sm text-muted transition hover:border-brand-300 hover:text-brand-700">
              {uploading === "cover" ? "در حال آپلود…" : "انتخاب تصویر (حداکثر ۵ مگابایت)"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="hidden"
                disabled={uploading === "cover"}
                onChange={(e) => handleUpload(e.target.files?.[0], "cover")}
              />
            </label>
          )}
        </section>

        <section className="space-y-3 rounded-2xl bg-white p-5 ring-1 ring-line">
          <h2 className="text-sm font-bold">برچسب‌ها</h2>
          <TagInput value={tags} onChange={touch(setTags)} placeholder="برچسب را بنویسید و Enter بزنید" />
        </section>

        <section className="space-y-4 rounded-2xl bg-white p-5 ring-1 ring-line">
          <label className="block space-y-1.5">
            <span className="text-sm font-bold">نامک (آدرس)</span>
            <input
              name="slug"
              value={slug}
              onChange={(e) => touch(setSlug)(e.target.value)}
              placeholder={previewSlug(title) || "از عنوان ساخته می‌شود"}
              className={inputClass}
            />
            <span className="block truncate text-xs text-muted" dir="ltr">
              /blog/{previewSlug(slug || title) || "…"}
            </span>
            <FieldError messages={errors.slug} />
          </label>

          <label className="block space-y-1.5">
            <span className="text-sm font-bold">خلاصه</span>
            <textarea
              name="excerpt"
              value={excerpt}
              onChange={(e) => touch(setExcerpt)(e.target.value)}
              rows={4}
              maxLength={500}
              placeholder="اگر خالی بماند، از ابتدای متن ساخته می‌شود."
              className={`${inputClass} resize-y leading-7`}
            />
            <FieldError messages={errors.excerpt} />
          </label>

          <label className="block space-y-1.5">
            <span className="text-sm font-bold">نویسنده</span>
            <input
              name="authorName"
              value={authorName}
              onChange={(e) => touch(setAuthorName)(e.target.value)}
              maxLength={100}
              placeholder="پیش‌فرض: نام مدیر"
              className={inputClass}
            />
          </label>
        </section>
      </aside>
    </form>
  );
}
