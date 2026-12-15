import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { deleteTherapist } from "@/app/admin/actions";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { TherapistApplication } from "@/components/admin/TherapistApplication";
import { TherapistAvatar } from "@/components/therapists/TherapistAvatar";
import { listAdminTherapists } from "@/lib/admin-api";
import { ApiError } from "@/lib/api";
import { faNumber, sessionTypeLabels } from "@/lib/format";

export const metadata: Metadata = { title: "درمانگران" };

const notices: Record<string, { tone: "ok" | "error"; text: string }> = {
  saved: { tone: "ok", text: "اطلاعات درمانگر ذخیره شد." },
  deleted: { tone: "ok", text: "درمانگر حذف شد." },
  approved: { tone: "ok", text: "درمانگر تأیید شد و پروفایلش اکنون عمومی است." },
  rejected: { tone: "ok", text: "درخواست رد شد. درمانگر دلیل را می‌بیند و می‌تواند دوباره درخواست بدهد." },
  "already-decided": { tone: "error", text: "این درخواست قبلاً بررسی یا حذف شده است." },
  "has-appointments": { tone: "error", text: "این درمانگر نوبت ثبت‌شده دارد. به جای حذف، او را غیرفعال کنید." },
};

export default function AdminTherapistsPage({ searchParams }: PageProps<"/admin/therapists">) {
  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold">درمانگران</h1>
          <p className="mt-1 text-sm text-muted">درمانگرانی که در صفحه اصلی و صفحه رزرو نمایش داده می‌شوند</p>
        </div>
        <Link
          href="/admin/therapists/new"
          className="rounded-xl bg-brand-600 px-5 py-2.5 font-bold text-white shadow-lg shadow-brand-600/20 transition hover:bg-brand-700"
        >
          + درمانگر جدید
        </Link>
      </div>

      <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-white ring-1 ring-line" />}>
        <TherapistTable searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function TherapistTable({ searchParams }: { searchParams: PageProps<"/admin/therapists">["searchParams"] }) {
  const sp = await searchParams;
  const key = ["saved", "deleted", "approved", "rejected"].find((k) => sp[k]) ?? (typeof sp.error === "string" ? sp.error : undefined);
  const notice = key ? notices[key] : undefined;

  const result = await listAdminTherapists().catch((error: unknown) => {
    if (error instanceof ApiError) return error;
    throw error;
  });
  if (result instanceof ApiError) return <p className="rounded-2xl bg-red-50 p-6 text-red-700">{result.message}</p>;

  const applications = result.filter((t) => t.approval === "pending");
  const therapists = result.filter((t) => t.approval !== "pending");

  return (
    <>
      {notice && (
        <p
          role="status"
          className={`mb-4 rounded-2xl px-4 py-3 text-sm ring-1 ${
            notice.tone === "ok" ? "bg-brand-50 text-brand-800 ring-brand-100" : "bg-red-50 text-red-700 ring-red-100"
          }`}
        >
          {notice.text}
        </p>
      )}

      {applications.length > 0 && (
        <section className="mb-6 overflow-hidden rounded-2xl bg-white ring-1 ring-amber-200">
          <h2 className="bg-amber-50 px-5 py-3 font-bold text-amber-900">درخواست‌های عضویت ({faNumber(applications.length)})</h2>
          <ul className="divide-y divide-line">
            {applications.map((t) => (
              <TherapistApplication key={t.id} therapist={t} />
            ))}
          </ul>
        </section>
      )}

      <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-line">
        {therapists.length === 0 ? (
          <div className="p-12 text-center text-muted">
            هنوز درمانگری ثبت نشده است.{" "}
            <Link href="/admin/therapists/new" className="font-bold text-brand-700">
              اولین درمانگر را اضافه کنید
            </Link>
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {therapists.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center gap-4 px-5 py-4">
                <TherapistAvatar name={t.fullName} photoUrl={t.photoUrl} accent={t.accent} className="size-12 text-base" />
                <div className="min-w-0 flex-1">
                  <Link href={`/admin/therapists/${t.id}/edit`} className="font-bold hover:text-brand-700">
                    {t.fullName}
                  </Link>
                  <p className="text-sm text-muted">
                    {t.title} ·{" "}
                    {[t.offersOnline && sessionTypeLabels.online, t.offersInPerson && sessionTypeLabels.inPerson]
                      .filter(Boolean)
                      .join("، ")}{" "}
                    · {faNumber(t.schedule.length)} بازه کاری در هفته
                  </p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                    t.isActive ? "bg-brand-50 text-brand-700" : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {t.isActive ? "فعال" : t.approval === "rejected" ? "رد شده" : "غیرفعال"}
                </span>
                <div className="flex items-center gap-1 text-sm">
                  {t.isActive && (
                    <Link
                      href={`/therapists/${encodeURIComponent(t.slug)}`}
                      target="_blank"
                      className="rounded-lg px-2.5 py-1.5 text-muted hover:bg-brand-50 hover:text-brand-700"
                    >
                      مشاهده
                    </Link>
                  )}
                  <Link
                    href={`/admin/therapists/${t.id}/edit`}
                    className="rounded-lg px-2.5 py-1.5 text-muted hover:bg-brand-50 hover:text-brand-700"
                  >
                    ویرایش
                  </Link>
                  <ConfirmButton action={deleteTherapist.bind(null, t.id)} message={`«${t.fullName}» حذف شود؟`}>
                    حذف
                  </ConfirmButton>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
