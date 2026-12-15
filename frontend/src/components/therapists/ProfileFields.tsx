"use client";

/** Form controls shared by the admin's therapist editor and the therapist's own profile page. */

import { useState } from "react";
import { TagInput } from "@/components/admin/TagInput";
import { inputClass } from "@/components/admin/ui";
import { accents } from "@/lib/accents";
import { dayNames, persianWeek } from "@/lib/format";
import type { Accent, DayOfWeek, WorkingHours } from "@/lib/types";
import { uploadImage } from "@/lib/upload-client";

export function ScheduleEditor({ value: schedule, onChange }: { value: WorkingHours[]; onChange: (next: WorkingHours[]) => void }) {
  const addRange = (day: DayOfWeek) => {
    const last = schedule.filter((h) => h.day === day).at(-1);
    const start = last ? last.end : "09:00";
    const hour = Math.min(23, Number(start.slice(0, 2)) + 4);
    onChange([...schedule, { day, start, end: `${String(hour).padStart(2, "0")}:00` }]);
  };

  const updateRange = (index: number, patch: Partial<WorkingHours>) =>
    onChange(schedule.map((h, i) => (i === index ? { ...h, ...patch } : h)));

  return (
    <ul className="divide-y divide-line rounded-xl ring-1 ring-line">
      {persianWeek.map((day) => {
        const ranges = schedule.map((h, index) => ({ h, index })).filter(({ h }) => h.day === day);
        return (
          <li key={day} className="flex flex-wrap items-center gap-3 px-4 py-3">
            <span className="w-20 text-sm font-medium">{dayNames[day]}</span>
            <div className="flex flex-1 flex-wrap gap-2">
              {ranges.length === 0 && <span className="py-1.5 text-sm text-muted/60">تعطیل</span>}
              {ranges.map(({ h, index }) => (
                <span key={index} className="flex items-center gap-1.5 rounded-xl bg-surface px-2 py-1 text-sm" dir="ltr">
                  <input
                    type="time"
                    value={h.start}
                    step={900}
                    onChange={(e) => updateRange(index, { start: e.target.value })}
                    className="rounded-lg bg-white px-2 py-1 ring-1 ring-line"
                    aria-label={`شروع ${dayNames[day]}`}
                  />
                  <span className="text-muted">–</span>
                  <input
                    type="time"
                    value={h.end}
                    step={900}
                    onChange={(e) => updateRange(index, { end: e.target.value })}
                    className="rounded-lg bg-white px-2 py-1 ring-1 ring-line"
                    aria-label={`پایان ${dayNames[day]}`}
                  />
                  <button
                    type="button"
                    onClick={() => onChange(schedule.filter((_, i) => i !== index))}
                    aria-label="حذف بازه"
                    className="grid size-6 place-items-center rounded-full text-muted hover:bg-red-50 hover:text-red-600"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
            <button
              type="button"
              onClick={() => addRange(day)}
              className="rounded-lg px-3 py-1.5 text-sm text-brand-700 hover:bg-brand-50"
            >
              + بازه
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** Specialties, approaches, languages and education. */
export function BackgroundFields({
  specialties,
  onSpecialties,
  approaches,
  onApproaches,
  languages,
  onLanguages,
  education,
  onEducation,
}: {
  specialties: string[];
  onSpecialties: (next: string[]) => void;
  approaches: string[];
  onApproaches: (next: string[]) => void;
  languages: string[];
  onLanguages: (next: string[]) => void;
  /** One entry per line. */
  education: string;
  onEducation: (next: string) => void;
}) {
  return (
    <>
      <div className="space-y-1.5">
        <span className="text-sm">حوزه‌های تخصصی</span>
        <TagInput value={specialties} onChange={onSpecialties} placeholder="مثلاً اضطراب، Enter" />
      </div>
      <div className="space-y-1.5">
        <span className="text-sm">رویکردهای درمانی</span>
        <TagInput value={approaches} onChange={onApproaches} placeholder="مثلاً CBT، Enter" />
      </div>
      <div className="space-y-1.5">
        <span className="text-sm">زبان‌های جلسه</span>
        <TagInput value={languages} onChange={onLanguages} placeholder="مثلاً فارسی، Enter" />
      </div>
      <label className="block space-y-1.5">
        <span className="text-sm">
          تحصیلات و دوره‌ها <span className="text-muted">(هر مورد در یک خط)</span>
        </span>
        <textarea
          value={education}
          onChange={(e) => onEducation(e.target.value)}
          rows={3}
          placeholder="مثلاً دکتری روان‌شناسی بالینی، دانشگاه تهران"
          className={`${inputClass} resize-y leading-7`}
        />
      </label>
    </>
  );
}

export const splitLines = (text: string) =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

export function PhotoField({
  value,
  onChange,
  uploadRoute,
}: {
  value: string;
  onChange: (url: string) => void;
  uploadRoute?: string;
}) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <>
      {value ? (
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={value} alt="" className="size-16 rounded-full object-cover" />
          <button type="button" onClick={() => onChange("")} className="text-sm text-red-600 hover:underline">
            حذف تصویر
          </button>
        </div>
      ) : (
        <label className="block cursor-pointer rounded-xl border-2 border-dashed border-line p-4 text-center text-sm text-muted transition hover:border-brand-300 hover:text-brand-700">
          {uploading ? "در حال آپلود…" : "انتخاب تصویر (اختیاری)"}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            disabled={uploading}
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              setUploading(true);
              setError(null);
              try {
                onChange(await uploadImage(file, uploadRoute));
              } catch (err) {
                setError(err instanceof Error ? err.message : "آپلود ناموفق بود.");
              } finally {
                setUploading(false);
              }
            }}
          />
        </label>
      )}
      {error && <p className="text-sm text-red-600">{error}</p>}
      <p className="text-xs text-muted">بدون تصویر، حروف اول نام روی رنگ کارت نمایش داده می‌شود.</p>
    </>
  );
}

export function AccentPicker({ value, onChange }: { value: Accent; onChange: (next: Accent) => void }) {
  return (
    <div className="space-y-2">
      <span className="text-sm">رنگ کارت</span>
      <div className="flex flex-wrap gap-2">
        {(Object.keys(accents) as Accent[]).map((key) => (
          <button
            key={key}
            type="button"
            title={accents[key].label}
            aria-label={accents[key].label}
            aria-pressed={value === key}
            onClick={() => onChange(key)}
            className={`size-8 rounded-full ring-offset-2 transition ${accents[key].swatch} ${
              value === key ? "ring-2 ring-ink" : "hover:scale-110"
            }`}
          />
        ))}
      </div>
    </div>
  );
}
