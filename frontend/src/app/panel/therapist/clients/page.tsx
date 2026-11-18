import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState, PageTitle, PanelSkeleton, panelCard } from "@/components/panel/ui";
import { inputClass } from "@/components/admin/ui";
import { ApiError } from "@/lib/api";
import { faNumber, formatPhone, formatSlot } from "@/lib/format";
import { getTherapistClients, orError } from "@/lib/user-api";

export const metadata: Metadata = { title: "مراجعان من" };

type Props = PageProps<"/panel/therapist/clients">;

export default function ClientsPage({ searchParams }: Props) {
  return (
    <div className="mx-auto max-w-5xl">
      <PageTitle title="مراجعان من" subtitle="مراجعانی که با شما نوبت رزرو کرده‌اند" />
      <Suspense fallback={<PanelSkeleton className="h-96" />}>
        <ClientList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function ClientList({ searchParams }: { searchParams: Props["searchParams"] }) {
  const raw = (await searchParams).q;
  const q = (Array.isArray(raw) ? raw[0] : raw)?.trim() ?? "";
  const clients = await orError(getTherapistClients(q || undefined));
  if (clients instanceof ApiError) return <p className="rounded-2xl bg-red-50 p-6 text-red-700">{clients.message}</p>;

  return (
    <div className={panelCard}>
      <form className="mb-5 flex gap-2" role="search">
        <input name="q" defaultValue={q} placeholder="جستجوی نام یا شماره موبایل…" className={inputClass} />
        <button className="shrink-0 rounded-xl bg-brand-600 px-5 font-bold text-white hover:bg-brand-700">جستجو</button>
      </form>

      {clients.length === 0 ? (
        <EmptyState icon="👥" title={q ? "مراجعی با این مشخصات پیدا نشد" : "هنوز مراجعی ندارید"}>
          {!q && "وقتی مراجعی از طریق سایت با شما نوبت بگیرد، اینجا نمایش داده می‌شود."}
        </EmptyState>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {clients.map((c) => (
            <li key={c.id}>
              <Link
                href={`/panel/therapist/clients/${c.id}`}
                className="flex h-full flex-col gap-3 rounded-2xl p-4 ring-1 ring-line transition hover:bg-surface hover:ring-brand-300"
              >
                <div className="flex items-center gap-3">
                  <span className="grid size-11 shrink-0 place-items-center rounded-full bg-gradient-to-br from-violet-400 to-sky-400 font-black text-white">
                    {c.fullName.charAt(0)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-bold">{c.fullName}</p>
                    <p className="text-sm text-muted" dir="ltr">
                      {formatPhone(c.phone)}
                    </p>
                  </div>
                  <span className="ms-auto shrink-0 rounded-full bg-brand-50 px-2.5 py-1 text-xs text-brand-700">
                    {faNumber(c.sessionCount)} جلسه
                  </span>
                </div>
                <div className="space-y-1 text-xs text-muted">
                  <p>
                    جلسه بعدی:{" "}
                    <span className={c.nextSessionAt ? "font-bold text-ink" : ""}>{c.nextSessionAt ? formatSlot(c.nextSessionAt) : "—"}</span>
                  </p>
                  <p>آخرین جلسه: {c.lastSessionAt ? formatSlot(c.lastSessionAt) : "—"}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
