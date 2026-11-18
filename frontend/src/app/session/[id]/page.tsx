import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { VideoSession } from "@/components/session/VideoSession";
import { Logo } from "@/components/site/Logo";
import { ApiError } from "@/lib/api";
import { site } from "@/lib/site";
import { getVideoSession, orError } from "@/lib/user-api";
import { panelHome } from "@/lib/user-session";

export const metadata: Metadata = { title: "جلسه تصویری", robots: { index: false } };

type Props = PageProps<"/session/[id]">;

export default function SessionPage({ params }: Props) {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-surface">
      <header className="flex h-16 items-center gap-2 border-b border-line bg-white px-4 sm:px-8">
        <Link href="/" className="flex items-center gap-2">
          <Logo className="size-7" />
          <span className="font-extrabold text-brand-800">{site.name}</span>
        </Link>
        <span className="text-sm text-muted">· جلسه تصویری</span>
      </header>
      <main className="flex-1 p-4 sm:p-8">
        <Suspense fallback={<div className="mx-auto h-96 max-w-5xl animate-pulse rounded-3xl bg-white ring-1 ring-line" />}>
          <Session params={params} />
        </Suspense>
      </main>
    </div>
  );
}

async function Session({ params }: { params: Props["params"] }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();

  const info = await orError(getVideoSession(id));
  if (info instanceof ApiError) {
    if (info.status === 404) notFound();
    return <p className="mx-auto max-w-md rounded-2xl bg-red-50 p-6 text-red-700">{info.message}</p>;
  }

  return <VideoSession key={info.appointmentId} info={info} homeHref={panelHome[info.role]} />;
}
