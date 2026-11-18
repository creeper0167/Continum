import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid flex-1 place-items-center px-4 py-24 text-center">
      <div>
        <p className="text-7xl font-black text-brand-200">۴۰۴</p>
        <h1 className="mt-4 text-2xl font-extrabold">صفحه‌ای که دنبالش بودید پیدا نشد</h1>
        <p className="mt-3 text-muted">ممکن است آدرس اشتباه باشد یا این صفحه حذف شده باشد.</p>
        <div className="mt-8 flex justify-center gap-3">
          <Link href="/" className="rounded-full bg-brand-600 px-6 py-2.5 font-bold text-white hover:bg-brand-700">
            صفحه اصلی
          </Link>
          <Link href="/blog" className="rounded-full bg-white px-6 py-2.5 font-bold text-brand-700 ring-1 ring-line">
            وبلاگ
          </Link>
        </div>
      </div>
    </main>
  );
}
