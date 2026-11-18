import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { setAppointmentStatus } from "@/app/admin/actions";
import { Pagination } from "@/components/blog/Pagination";
import { listAppointments } from "@/lib/admin-api";
import { ApiError } from "@/lib/api";
import { faNumber, formatDay, sessionTypeLabels } from "@/lib/format";
import type { AppointmentStatus } from "@/lib/types";

export const metadata: Metadata = { title: "نوبت‌ها" };

type SearchParams = PageProps<"/admin/appointments">["searchParams"];

const statusLabels: Record<AppointmentStatus, { label: string; className: string }> = {
  pending: { label: "در انتظار تأیید", className: "bg-amber-50 text-amber-700" },
  confirmed: { label: "تأییدشده", className: "bg-brand-50 text-brand-700" },
  cancelled: { label: "لغوشده", className: "bg-slate-100 text-slate-500" },
};

function first(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value)?.trim() || undefined;
}

export default function AppointmentsPage({ searchParams }: PageProps<"/admin/appointments">) {
  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold">نوبت‌ها</h1>
        <p className="mt-1 text-sm text-muted">درخواست‌های رزرو ثبت‌شده از سایت</p>
      </div>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-white ring-1 ring-line" />}>
        <AppointmentsTable searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function AppointmentsTable({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const page = Math.max(1, Number(first(sp.page)) || 1);
  const scope = first(sp.scope) === "past" ? "past" : "upcoming";
  const status = first(sp.status);
  const error = first(sp.error);

  const href = (overrides: { page?: number; scope?: string; status?: string | null }) => {
    const params = new URLSearchParams();
    const next = { page, scope, status, ...overrides };
    if (next.scope === "past") params.set("scope", "past");
    if (next.status) params.set("status", next.status);
    if (next.page && next.page > 1) params.set("page", String(next.page));
    const query = params.toString();
    return query ? `/admin/appointments?${query}` : "/admin/appointments";
  };
  const returnTo = href({});

  const result = await listAppointments({ page, scope, status }).catch((e: unknown) => {
    if (e instanceof ApiError) return e;
    throw e;
  });
  if (result instanceof ApiError) return <p className="rounded-2xl bg-red-50 p-6 text-red-700">{result.message}</p>;

  const tab = (active: boolean) =>
    `rounded-lg px-4 py-1.5 text-sm transition ${active ? "bg-brand-600 text-white" : "text-muted hover:text-ink"}`;

  return (
    <>
      {error === "slot-taken" && (
        <p role="alert" className="mb-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">
          این زمان اکنون نوبت دیگری دارد و نمی‌توان این نوبت را دوباره فعال کرد.
        </p>
      )}

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1 rounded-xl bg-white p-1 ring-1 ring-line">
          <Link href={href({ scope: "upcoming", page: 1 })} className={tab(scope === "upcoming")}>
            پیش رو
          </Link>
          <Link href={href({ scope: "past", page: 1 })} className={tab(scope === "past")}>
            گذشته
          </Link>
        </div>
        <div className="flex gap-1 rounded-xl bg-white p-1 ring-1 ring-line">
          <Link href={href({ status: null, page: 1 })} className={tab(!status)}>
            همه
          </Link>
          {(Object.keys(statusLabels) as AppointmentStatus[]).map((s) => (
            <Link key={s} href={href({ status: s, page: 1 })} className={tab(status === s)}>
              {statusLabels[s].label}
            </Link>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-line">
        {result.items.length === 0 ? (
          <p className="p-12 text-center text-muted">نوبتی پیدا نشد.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-surface text-muted">
                <tr>
                  <th className="px-5 py-3 text-start font-medium">زمان</th>
                  <th className="px-5 py-3 text-start font-medium">درمانگر</th>
                  <th className="px-5 py-3 text-start font-medium">مراجع</th>
                  <th className="px-5 py-3 text-start font-medium">وضعیت</th>
                  <th className="px-5 py-3 text-end font-medium">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {result.items.map((a) => (
                  <tr key={a.id} className="align-top">
                    <td className="whitespace-nowrap px-5 py-4">
                      <p className="font-bold">{formatDay(a.startsAt)}</p>
                      <p className="text-muted">
                        ساعت {faNumber(a.startsAt.slice(11, 16))} · {sessionTypeLabels[a.sessionType]}
                      </p>
                    </td>
                    <td className="px-5 py-4">{a.therapistName}</td>
                    <td className="max-w-xs px-5 py-4">
                      <p className="font-medium">{a.clientName}</p>
                      <a href={`tel:${a.clientPhone}`} dir="ltr" className="text-brand-700 hover:underline">
                        {faNumber(a.clientPhone)}
                      </a>
                      {a.note && <p className="mt-1 text-xs leading-6 text-muted">{a.note}</p>}
                    </td>
                    <td className="px-5 py-4">
                      <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${statusLabels[a.status].className}`}>
                        {statusLabels[a.status].label}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-1 whitespace-nowrap">
                        {a.status !== "confirmed" && (
                          <form action={setAppointmentStatus.bind(null, a.id, "confirmed", returnTo)}>
                            <button className="rounded-lg px-2.5 py-1.5 text-brand-700 hover:bg-brand-50">تأیید</button>
                          </form>
                        )}
                        {a.status !== "cancelled" && (
                          <form action={setAppointmentStatus.bind(null, a.id, "cancelled", returnTo)}>
                            <button className="rounded-lg px-2.5 py-1.5 text-red-600 hover:bg-red-50">لغو</button>
                          </form>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="mt-4 text-sm text-muted">{faNumber(result.totalCount)} نوبت</p>
      <Pagination page={result.page} totalPages={result.totalPages} buildHref={(p) => href({ page: p })} />
    </>
  );
}
