"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavItem = { href: string; label: string; icon: string; external?: boolean };

/** Sidebar links with the current section highlighted. */
export function PanelNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  // The longest matching prefix wins, so the dashboard isn't highlighted on its sub-pages.
  const active = items
    .filter((i) => !i.external && (pathname === i.href || pathname.startsWith(`${i.href}/`)))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  return (
    <nav className="flex gap-1 overflow-x-auto px-3 pb-3 [scrollbar-width:none] lg:flex-col lg:pb-0">
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={item.href === active ? "page" : undefined}
          className={`flex items-center gap-2.5 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-medium transition ${
            item.href === active ? "bg-brand-50 text-brand-700" : "text-muted hover:bg-brand-50/60 hover:text-brand-700"
          }`}
        >
          <span aria-hidden className="text-base">
            {item.icon}
          </span>
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
