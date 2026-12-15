import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PostCardSkeleton } from "@/components/feed/PostCard";
import { PostDetail } from "@/components/feed/PostDetail";
import { ApiError } from "@/lib/api";
import { getFeedPost } from "@/lib/feed";
import { orError } from "@/lib/user-api";
import { getUserSession } from "@/lib/user-session";

export const metadata: Metadata = { title: "پست", robots: { index: false } };

type Props = PageProps<"/feed/[id]">;

export default function PostPage({ params }: Props) {
  return (
    <div className="mx-auto max-w-2xl px-4 pt-8">
      <Link href="/feed" className="mb-4 inline-block text-sm text-muted hover:text-brand-700">
        → بازگشت به فید
      </Link>
      <Suspense fallback={<PostCardSkeleton />}>
        <Detail params={params} />
      </Suspense>
    </div>
  );
}

async function Detail({ params }: { params: Props["params"] }) {
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id) || id < 1 || id > 2_147_483_647) notFound();

  const [session, detail] = await Promise.all([getUserSession(), orError(getFeedPost(id))]);
  if (detail instanceof ApiError) {
    if (detail.status === 404) notFound();
    return <p className="rounded-2xl bg-red-50 p-6 text-red-700">{detail.message}</p>;
  }
  return <PostDetail detail={detail} viewerRole={session?.role ?? "client"} />;
}
