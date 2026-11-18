"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { deleteJournalEntry, saveJournalEntry, type AccountFormState } from "@/app/panel/actions";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { FieldError, inputClass, SubmitButton } from "@/components/admin/ui";
import { moods } from "@/lib/format";
import type { JournalEntry } from "@/lib/types";
import { Alert, panelCard } from "./ui";

const prompts = [
  "امروز چه چیزی حالم را بهتر کرد؟",
  "چه فکری امروز بیشتر از همه ذهنم را مشغول کرد؟",
  "برای چه چیزی سپاسگزارم؟",
  "بدنم امروز چه حسی داشت؟",
];

export function JournalEditor({ entry }: { entry?: JournalEntry }) {
  const [state, action, pending] = useActionState<AccountFormState, FormData>(saveJournalEntry, {});
  const [title, setTitle] = useState(entry?.title ?? "");
  const [content, setContent] = useState(entry?.content ?? "");
  const [mood, setMood] = useState<number | null>(entry?.mood ?? null);
  const errors = state.fieldErrors ?? {};

  return (
    <form action={action} className={`${panelCard} space-y-5`}>
      <input type="hidden" name="id" value={entry?.id ?? ""} />
      <input type="hidden" name="mood" value={mood ?? ""} />

      {state.error && <Alert>{state.error}</Alert>}

      <fieldset>
        <legend className="mb-2 text-sm font-medium">حال‌وهوای امروز</legend>
        <div className="flex flex-wrap gap-2">
          {moods.map((m) => (
            <button
              key={m.value}
              type="button"
              aria-pressed={mood === m.value}
              onClick={() => setMood(mood === m.value ? null : m.value)}
              className={`flex w-16 flex-col items-center gap-1 rounded-2xl py-2 text-xs ring-1 transition ${
                mood === m.value ? "bg-brand-50 font-bold text-brand-800 ring-brand-400" : "ring-line hover:ring-brand-200"
              }`}
            >
              <span className="text-2xl">{m.emoji}</span>
              {m.label}
            </button>
          ))}
        </div>
        <FieldError messages={errors.mood} />
      </fieldset>

      <label className="block space-y-1.5">
        <span className="text-sm font-medium">
          عنوان <span className="text-muted">(اختیاری)</span>
        </span>
        <input name="title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={150} className={inputClass} />
        <FieldError messages={errors.title} />
      </label>

      <label className="block space-y-1.5">
        <span className="text-sm font-medium">متن یادداشت</span>
        <textarea
          name="content"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          rows={12}
          maxLength={20000}
          required
          placeholder="هر چه در ذهن دارید بنویسید…"
          className={`${inputClass} resize-y leading-8`}
        />
        <FieldError messages={errors.content} />
      </label>

      {!content && (
        <div>
          <p className="mb-2 text-xs text-muted">ایده برای شروع:</p>
          <div className="flex flex-wrap gap-2">
            {prompts.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setContent(`${p}\n`)}
                className="rounded-full bg-surface px-3 py-1.5 text-xs ring-1 ring-line transition hover:ring-brand-300"
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 border-t border-line pt-5">
        <SubmitButton pending={pending} disabled={pending || !content.trim()}>
          {entry ? "ذخیره تغییرات" : "ذخیره یادداشت"}
        </SubmitButton>
        <Link href="/panel/client/journal" className="text-sm text-muted hover:text-ink">
          انصراف
        </Link>
        {entry && (
          <span className="ms-auto">
            <ConfirmButton action={deleteJournalEntry.bind(null, entry.id)} message="این یادداشت برای همیشه حذف شود؟">
              حذف یادداشت
            </ConfirmButton>
          </span>
        )}
      </div>
    </form>
  );
}
