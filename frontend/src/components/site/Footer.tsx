import Link from "next/link";
import { site } from "@/lib/site";
import { Logo } from "./Logo";

export function Footer() {
  return (
    <footer className="mt-24 border-t border-line bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Logo className="size-7" />
          <div>
            <p className="font-bold text-brand-800">{site.name}</p>
            <p className="text-sm text-muted">{site.tagline}</p>
          </div>
        </div>
        <nav className="flex gap-5 text-sm text-muted">
          <Link href="/therapists" className="hover:text-brand-700">
            درمانگران
          </Link>
          <Link href="/blog" className="hover:text-brand-700">
            وبلاگ
          </Link>
          <Link href="/canvas" className="hover:text-brand-700">
            بوم مدل کسب‌وکار
          </Link>
        </nav>
      </div>
    </footer>
  );
}
