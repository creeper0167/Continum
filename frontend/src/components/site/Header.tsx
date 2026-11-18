import Link from "next/link";
import { Suspense } from "react";
import { nav, site } from "@/lib/site";
import { getUserSession, panelHome } from "@/lib/user-session";
import { Logo } from "./Logo";

export function Header() {
  return (
    <header className="sticky top-0 z-30 border-b border-line/70 bg-white/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
        <Link href="/" className="flex shrink-0 items-center gap-2" aria-label={site.name}>
          <Logo />
          <span className="hidden text-lg font-extrabold text-brand-800 sm:inline">{site.name}</span>
        </Link>

        <nav className="flex min-w-0 items-center gap-0.5 overflow-x-auto text-sm font-medium [scrollbar-width:none] sm:gap-1">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="whitespace-nowrap rounded-full px-3 py-2 text-muted transition hover:bg-brand-50 hover:text-brand-700 sm:px-4"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <Suspense fallback={<span className="h-9 w-20 shrink-0 animate-pulse rounded-full bg-brand-50" />}>
          <AccountLink />
        </Suspense>
      </div>
    </header>
  );
}

async function AccountLink() {
  const session = await getUserSession();
  const base = "shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-sm font-bold transition";

  if (!session) {
    return (
      <Link href="/login" className={`${base} bg-brand-600 text-white hover:bg-brand-700`}>
        ورود
      </Link>
    );
  }

  return (
    <Link
      href={panelHome[session.role]}
      title={session.name}
      className={`${base} bg-brand-50 text-brand-700 ring-1 ring-brand-100 hover:bg-brand-100`}
    >
      پنل من
    </Link>
  );
}
