import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { logout } from "@/app/admin/actions";
import { Logo } from "@/components/site/Logo";
import { listAdminTherapists } from "@/lib/admin-api";
import { ApiError } from "@/lib/api";
import { faNumber } from "@/lib/format";
import { getAdminSession } from "@/lib/session";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: { default: "پنل مدیریت", template: `%s | پنل مدیریت ${site.name}` },
  robots: { index: false },
};

const links = [
  { href: "/admin", label: "نوشته‌های وبلاگ" },
  { href: "/admin/posts/new", label: "نوشته جدید" },
  { href: "/admin/feed", label: "پست‌های فید" },
  { href: "/admin/appointments", label: "نوبت‌ها" },
  { href: "/admin/therapists", label: "درمانگران" },
];

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-surface lg:flex-row">
      <aside className="border-b border-line bg-white lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:shrink-0 lg:border-e lg:border-b-0">
        <div className="flex h-16 items-center gap-2 px-6">
          <Logo className="size-7" />
          <span className="font-extrabold text-brand-800">پنل {site.name}</span>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:pb-0">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-medium text-muted transition hover:bg-brand-50 hover:text-brand-700"
            >
              {link.label}
              {link.href === "/admin/therapists" && (
                <Suspense>
                  <WaitingCount />
                </Suspense>
              )}
            </Link>
          ))}
          <Link
            href="/blog"
            target="_blank"
            className="whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-medium text-muted transition hover:bg-brand-50 hover:text-brand-700"
          >
            مشاهده وبلاگ ↗
          </Link>
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-end gap-4 border-b border-line bg-white/70 px-6 backdrop-blur">
          <Suspense fallback={<span className="h-4 w-24 animate-pulse rounded bg-brand-50" />}>
            <CurrentAdmin />
          </Suspense>
          <form action={logout}>
            <button className="rounded-xl px-3 py-1.5 text-sm text-muted ring-1 ring-line transition hover:text-red-600 hover:ring-red-200">
              خروج
            </button>
          </form>
        </header>
        <main className="flex-1 p-4 sm:p-8">{children}</main>
      </div>
    </div>
  );
}

/** Therapists waiting for approval; nothing else tells the admin about them. */
async function WaitingCount() {
  const therapists = await listAdminTherapists().catch((error: unknown) => {
    if (error instanceof ApiError) return [];
    throw error;
  });
  const waiting = therapists.filter((t) => t.approval === "pending").length;
  if (waiting === 0) return null;
  return (
    <span className="ms-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800">
      {faNumber(waiting)}
      <span className="sr-only"> درخواست عضویت</span>
    </span>
  );
}

async function CurrentAdmin() {
  const session = await getAdminSession();
  return <span className="text-sm text-muted">{session?.name || session?.username}</span>;
}
