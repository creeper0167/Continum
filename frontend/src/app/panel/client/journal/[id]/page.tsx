import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { JournalEditor } from "@/components/panel/JournalEditor";
import { PageTitle, PanelSkeleton } from "@/components/panel/ui";
import { ApiError } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { getJournalEntry, orError } from "@/lib/user-api";

export const metadata: Metadata = { title: "یادداشت" };

type Props = PageProps<"/panel/client/journal/[id]">;

export default function EntryPage({ params }: Props) {
  return (
    <div className="mx-auto max-w-3xl">
      <Suspense fallback={<PanelSkeleton className="h-[32rem]" />}>
        <Entry params={params} />
      </Suspense>
    </div>
  );
}

async function Entry({ params }: { params: Props["params"] }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();

  const entry = await orError(getJournalEntry(id));
  if (entry instanceof ApiError) {
    if (entry.status === 404) notFound();
    return <p className="rounded-2xl bg-red-50 p-6 text-red-700">{entry.message}</p>;
  }

  const edited = entry.updatedAt.slice(0, 16) !== entry.createdAt.slice(0, 16);
  return (
    <>
      <PageTitle
        title={entry.title ?? "یادداشت"}
        subtitle={`نوشته‌شده در ${formatDate(entry.createdAt)}${edited ? ` · ویرایش ${formatDate(entry.updatedAt)}` : ""}`}
      />
      <JournalEditor key={entry.updatedAt} entry={entry} />
    </>
  );
}
