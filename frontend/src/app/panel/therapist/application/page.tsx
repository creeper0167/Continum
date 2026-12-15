import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ResendApplicationForm } from "@/components/panel/ResendApplicationForm";
import { PageTitle, PanelSkeleton } from "@/components/panel/ui";
import { ApiError } from "@/lib/api";
import { getTherapistProfile, orError } from "@/lib/user-api";

export const metadata: Metadata = { title: "درخواست عضویت" };

export default function ApplicationPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle title="درخواست عضویت" subtitle="اطلاعات را اصلاح کنید تا مدیر سایت دوباره بررسی کند." />
      <Suspense fallback={<PanelSkeleton className="h-96" />}>
        <Application />
      </Suspense>
    </div>
  );
}

async function Application() {
  const profile = await orError(getTherapistProfile());
  if (profile instanceof ApiError) return <p className="rounded-2xl bg-red-50 p-6 text-red-700">{profile.message}</p>;
  // Only a declined application can be changed; the dashboard shows where the others stand.
  if (profile.approval !== "rejected") redirect("/panel/therapist");

  return (
    <>
      {profile.rejectionReason && (
        <p className="mb-4 whitespace-pre-line break-words rounded-2xl bg-red-50 px-5 py-4 text-sm leading-7 text-red-800">
          <span className="font-extrabold">دلیل رد درخواست: </span>
          {profile.rejectionReason}
        </p>
      )}
      <ResendApplicationForm initial={profile} />
    </>
  );
}
