import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { signOut } from "@/app/panel/actions";
import { PanelNav, type NavItem } from "@/components/panel/PanelNav";
import { Logo } from "@/components/site/Logo";
import { site } from "@/lib/site";
import { getUserSession } from "@/lib/user-session";

export const metadata: Metadata = {
  title: { default: "پنل کاربری", template: `%s | ${site.name}` },
  robots: { index: false },
};

const navByRole: Record<"client" | "therapist", NavItem[]> = {
  client: [
    { href: "/feed", label: "فید درمانگران", icon: "🌐", external: true },
    { href: "/panel/client", label: "خانه", icon: "🏠" },
    { href: "/panel/client/calendar", label: "تقویم جلسات", icon: "📅" },
    { href: "/panel/client/journal", label: "دفترچه روزانه", icon: "📓" },
    { href: "/therapists", label: "رزرو نوبت جدید", icon: "➕", external: true },
    { href: "/panel/settings", label: "تنظیمات حساب", icon: "⚙️" },
  ],
  therapist: [
    { href: "/feed", label: "فید درمانگران", icon: "🌐", external: true },
    { href: "/panel/therapist", label: "داشبورد", icon: "📊" },
    { href: "/panel/therapist/calendar", label: "تقویم جلسات", icon: "📅" },
    { href: "/panel/therapist/clients", label: "مراجعان من", icon: "👥" },
    { href: "/panel/therapist/profile", label: "پروفایل من", icon: "🪪" },
    { href: "/panel/settings", label: "تنظیمات حساب", icon: "⚙️" },
  ],
};

export default function PanelLayout({ children }: LayoutProps<"/panel">) {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-surface lg:flex-row">
      <aside className="border-b border-line bg-white lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:shrink-0 lg:border-e lg:border-b-0">
        <Link href="/" className="flex h-16 items-center gap-2 px-6">
          <Logo className="size-7" />
          <span className="font-extrabold text-brand-800">{site.name}</span>
        </Link>
        <Suspense fallback={<div className="mx-3 mb-3 h-10 animate-pulse rounded-xl bg-brand-50 lg:h-48" />}>
          <RoleNav />
        </Suspense>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between gap-4 border-b border-line bg-white/70 px-4 backdrop-blur sm:px-8">
          <Suspense fallback={<span className="h-4 w-32 animate-pulse rounded bg-brand-50" />}>
            <CurrentUser />
          </Suspense>
          <form action={signOut}>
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

async function RoleNav() {
  const session = await getUserSession();
  return <PanelNav items={session ? navByRole[session.role] : []} />;
}

async function CurrentUser() {
  const session = await getUserSession();
  if (!session) return <span />;
  return (
    <div className="flex min-w-0 items-center gap-2 text-sm">
      <span className="truncate font-bold">{session.name}</span>
      <span className="shrink-0 rounded-full bg-brand-50 px-2 py-0.5 text-xs text-brand-700">
        {session.role === "therapist" ? "درمانگر" : "مراجع"}
      </span>
    </div>
  );
}
