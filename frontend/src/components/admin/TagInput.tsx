"use client";

import { useState } from "react";
import { inputClass } from "./ui";

/** Chips input: Enter, comma or Persian comma adds a value. */
export function TagInput({
  value,
  onChange,
  placeholder = "بنویسید و Enter بزنید",
  max = 10,
}: {
  value: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
  max?: number;
}) {
  const [draft, setDraft] = useState("");

  const add = (raw: string) => {
    const item = raw.trim().replace(/^#/, "");
    if (item && !value.includes(item) && value.length < max) onChange([...value, item]);
    setDraft("");
  };

  return (
    <div className="space-y-2">
      {value.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {value.map((item) => (
            <span key={item} className="flex items-center gap-1 rounded-full bg-brand-50 py-1 ps-3 pe-1.5 text-xs text-brand-800">
              {item}
              <button
                type="button"
                aria-label={`حذف ${item}`}
                onClick={() => onChange(value.filter((v) => v !== item))}
                className="grid size-4 place-items-center rounded-full hover:bg-brand-200"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}
      <input
        value={draft}
        onChange={(e) => {
          const next = e.target.value;
          if (/[,،]$/.test(next)) add(next.slice(0, -1));
          else setDraft(next);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            add(draft);
          }
        }}
        onBlur={() => draft && add(draft)}
        placeholder={placeholder}
        className={inputClass}
      />
    </div>
  );
}
