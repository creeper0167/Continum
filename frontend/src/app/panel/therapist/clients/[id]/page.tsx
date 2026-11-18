import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { deleteClientNote } from "@/app/panel/actions";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { NoteForm } from "@/components/panel/NoteForm";
import { TherapistSessionRow } from "@/components/panel/TherapistSessionRow";
import { Alert, PanelSkeleton, StatCard, panelCard } from "@/components/panel/ui";
import { ApiError } from "@/lib/api";
import { faNumber, formatDate, formatPhone, formatSlot } from "@/lib/format";
import { getTherapistClient, orError } from "@/lib/user-api";

export const metadata: Metadata = { title: "پرونده مراجع" };

type Props = PageProps<"/panel/therapist/clients/[id]">;

export default function ClientDetailPage({ params, searchParams }: Props) {
  return (
    <div className="mx-auto max-w-5xl">
      <Link href="/panel/therapist/clients" className="mb-4 inline-block text-sm text-muted hover:text-brand-700">
        → همه مراجعان
      </Link>
      <Suspense fallback={<PanelSkeleton className="h-[30rem]" />}>
        <ClientFile params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function ClientFile({ params, searchParams }: Pick<Props, "params" | "searchParams">) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const { error } = await searchParams;

  const data = await orError(getTherapistClient(id));
  if (data instanceof ApiError) {
    if (data.status === 404) notFound();
    return <p className="rounded-2xl bg-red-50 p-6 text-red-700">{data.message}</p>;
  }

  const { client, appointments, notes } = data;
  const returnTo = `/panel/therapist/clients/${id}`;

  return (
    <div className="space-y-6">
      {error === "slot-taken" && <Alert>این زمان اکنون نوبت دیگری دارد و نمی‌توان این نوبت را دوباره فعال کرد.</Alert>}

      <section className={`${panelCard} flex flex-wrap items-center gap-4`}>
        <span className="grid size-16 shrink-0 place-items-center rounded-full bg-gradient-to-br from-violet-400 to-sky-400 text-2xl font-black text-white">
          {client.fullName.charAt(0)}
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-extrabold">{client.fullName}</h1>
          <p className="mt-1 flex flex-wrap gap-x-3 text-sm text-muted">
            <a href={`tel:${client.phone}`} dir="ltr" className="text-brand-700 hover:underline">
              {formatPhone(client.phone)}
            </a>
            <span>عضو از {formatDate(client.memberSince)}</span>
          </p>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="جلسات برگزارشده" value={faNumber(client.sessionCount)} />
        <StatCard label="جلسه بعدی" value={client.nextSessionAt ? formatSlot(client.nextSessionAt) : "—"} tone="sky" />
        <StatCard label="آخرین جلسه" value={client.lastSessionAt ? formatSlot(client.lastSessionAt) : "—"} tone="violet" />
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-5">
        <section className={`${panelCard} lg:col-span-3`}>
          <h2 className="font-bold">جلسات با شما</h2>
          <ul className="divide-y divide-line">
            {appointments.map((a) => (
              <TherapistSessionRow key={a.id} appointment={a} returnTo={returnTo} showDate hideClient />
            ))}
          </ul>
        </section>

        <section id="notes" className={`${panelCard} space-y-4 lg:col-span-2`}>
          <div>
            <h2 className="font-bold">یادداشت‌های خصوصی</h2>
            <p className="mt-1 text-xs text-muted">فقط شما این یادداشت‌ها را می‌بینید.</p>
          </div>
          <NoteForm clientId={id} />
          {notes.length > 0 && (
            <ul className="space-y-3">
              {notes.map((n) => (
                <li key={n.id} className="rounded-2xl bg-surface p-4">
                  <p className="whitespace-pre-line text-sm leading-7">{n.content}</p>
                  <div className="mt-2 flex items-center justify-between text-xs text-muted">
                    <span>{formatDate(n.createdAt)}</span>
                    <ConfirmButton action={deleteClientNote.bind(null, n.id)} message="این یادداشت حذف شود؟">
                      حذف
                    </ConfirmButton>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
