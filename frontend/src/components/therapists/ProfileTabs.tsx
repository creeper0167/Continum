"use client";

import { useState, type ReactNode } from "react";

type Tab = "posts" | "about";

/** Both tabs are rendered on the server; this only switches between them. */
export function ProfileTabs({ initial, posts, about }: { initial: Tab; posts: ReactNode; about: ReactNode }) {
  const [tab, setTab] = useState<Tab>(initial);
  const tabs: { value: Tab; label: string; content: ReactNode }[] = [
    { value: "posts", label: "پست‌ها", content: posts },
    { value: "about", label: "درباره درمانگر", content: about },
  ];

  return (
    <div>
      <div role="tablist" className="mb-6 flex gap-6 border-b border-line">
        {tabs.map((t) => (
          <button
            key={t.value}
            type="button"
            role="tab"
            id={`tab-${t.value}`}
            aria-selected={tab === t.value}
            aria-controls={`panel-${t.value}`}
            onClick={() => setTab(t.value)}
            className={`-mb-px border-b-2 px-1 pb-3 transition ${
              tab === t.value ? "border-brand-600 font-extrabold text-brand-700" : "border-transparent text-muted hover:text-ink"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tabs.map((t) => (
        <div key={t.value} role="tabpanel" id={`panel-${t.value}`} aria-labelledby={`tab-${t.value}`} hidden={tab !== t.value}>
          {t.content}
        </div>
      ))}
    </div>
  );
}
