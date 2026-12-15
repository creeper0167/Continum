import Link from "next/link";
import { Suspense } from "react";
import { SocialViewer } from "@/components/feed/SocialProvider";
import { memberNav, site, visitorNav } from "@/lib/site";
import { getUserSession, panelHome } from "@/lib/user-session";
import { HeaderNav } from "./HeaderNav";
import { Logo } from "./Logo";

export function Header() {
  return (
    <header className="sticky top-0 z-30 border-b border-line/70 bg-white/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
        {/* proxy.ts sends signed-in members from here to the feed. */}
        <Link href="/" className="flex shrink-0 items-center gap-2" aria-label={site.name}>
          <Logo />
          <span className="hidden text-lg font-extrabold text-brand-800 sm:inline">{site.name}</span>
        </Link>

        <Suspense fallback={<span className="h-9 w-20 shrink-0 animate-pulse rounded-full bg-brand-50" />}>
          <MemberOrVisitor />
        </Suspense>
      </div>
    </header>
  );
}

async function MemberOrVisitor() {
  const session = await getUserSession();
  const button = "shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-sm font-bold transition";

  if (!session) {
    return (
      <>
        <SocialViewer viewer={null} />
        <HeaderNav items={visitorNav} />
        <div className="flex shrink-0 items-center gap-1">
          <Link href="/login" className={`${button} text-brand-700 hover:bg-brand-50`}>
            ورود
          </Link>
          <Link href="/register" className={`${button} hidden bg-brand-600 text-white hover:bg-brand-700 sm:block`}>
            ثبت‌نام
          </Link>
        </div>
      </>
    );
  }

  return (
    <>
      <SocialViewer viewer={`${session.role}-${session.id}`} />
      <HeaderNav items={memberNav} />
      <Link
        href={panelHome[session.role]}
        title={session.name}
        className={`${button} bg-brand-50 text-brand-700 ring-1 ring-brand-100 hover:bg-brand-100`}
      >
        پنل من
      </Link>
    </>
  );
}
