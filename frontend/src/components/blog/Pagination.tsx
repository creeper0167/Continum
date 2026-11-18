import Link from "next/link";
import { faNumber } from "@/lib/format";

export function Pagination({
  page,
  totalPages,
  buildHref,
}: {
  page: number;
  totalPages: number;
  buildHref: (page: number) => string;
}) {
  if (totalPages <= 1) return null;

  const pages = Array.from({ length: totalPages }, (_, i) => i + 1).filter(
    (p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1,
  );

  const base = "grid h-10 min-w-10 place-items-center rounded-full px-3 text-sm transition";

  return (
    <nav className="mt-12 flex items-center justify-center gap-2" aria-label="صفحه‌بندی">
      {page > 1 && (
        <Link href={buildHref(page - 1)} className={`${base} border border-line bg-white hover:border-brand-300`}>
          قبلی
        </Link>
      )}
      {pages.map((p, i) => (
        <span key={p} className="flex items-center gap-2">
          {i > 0 && pages[i - 1] !== p - 1 && <span className="text-muted">…</span>}
          <Link
            href={buildHref(p)}
            aria-current={p === page ? "page" : undefined}
            className={
              p === page
                ? `${base} bg-brand-600 font-bold text-white`
                : `${base} border border-line bg-white hover:border-brand-300`
            }
          >
            {faNumber(p)}
          </Link>
        </span>
      ))}
      {page < totalPages && (
        <Link href={buildHref(page + 1)} className={`${base} border border-line bg-white hover:border-brand-300`}>
          بعدی
        </Link>
      )}
    </nav>
  );
}
