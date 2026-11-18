import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { TherapistEditor } from "@/components/admin/TherapistEditor";
import { getAdminTherapist } from "@/lib/admin-api";
import { ApiError } from "@/lib/api";

export const metadata: Metadata = { title: "ویرایش درمانگر" };

type Props = PageProps<"/admin/therapists/[id]/edit">;

export default function EditTherapistPage({ params }: Props) {
  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="mb-6 text-2xl font-extrabold">ویرایش درمانگر</h1>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white ring-1 ring-line" />}>
        <EditForm params={params} />
      </Suspense>
    </div>
  );
}

async function EditForm({ params }: { params: Props["params"] }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();

  const result = await getAdminTherapist(id).catch((error: unknown) => {
    if (error instanceof ApiError) return error;
    throw error;
  });

  if (result instanceof ApiError) {
    if (result.status === 404) notFound();
    return <p className="rounded-2xl bg-red-50 p-6 text-red-700">{result.message}</p>;
  }

  return <TherapistEditor therapist={result} />;
}
