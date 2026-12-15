"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function HeaderNav({ items }: { items: { href: string; label: string }[] }) {
  const pathname = usePathname();

  return (
    <nav className="flex min-w-0 items-center gap-0.5 overflow-x-auto text-sm font-medium [scrollbar-width:none] sm:gap-1">
      {items.map((item) => {
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`whitespace-nowrap rounded-full px-3 py-2 transition hover:bg-brand-50 hover:text-brand-700 sm:px-4 ${
              active ? "font-bold text-brand-700" : "text-muted"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
