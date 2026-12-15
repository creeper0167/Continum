import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { TherapistProfileForm } from "@/components/panel/TherapistProfileForm";
import { PageTitle, PanelSkeleton } from "@/components/panel/ui";
import { ApiError } from "@/lib/api";
import { getTherapistProfile, orError } from "@/lib/user-api";

export const metadata: Metadata = { title: "پروفایل من" };

export default function TherapistProfilePage() {
  return (
    <div className="mx-auto max-w-5xl">
      <Suspense fallback={<PanelSkeleton className="h-96" />}>
        <Profile />
      </Suspense>
    </div>
  );
}

async function Profile() {
  const profile = await orError(getTherapistProfile());
  if (profile instanceof ApiError) return <p className="rounded-2xl bg-red-50 p-6 text-red-700">{profile.message}</p>;

  return (
    <>
      <PageTitle
        title="پروفایل من"
        subtitle="آنچه مراجعان در صفحه عمومی شما می‌بینند."
        action={
          profile.isActive ? (
            <Link
              href={`/therapists/${encodeURIComponent(profile.slug)}`}
              className="rounded-xl bg-white px-4 py-2 text-sm font-medium text-brand-700 ring-1 ring-line hover:ring-brand-300"
            >
              مشاهده صفحه عمومی ←
            </Link>
          ) : (
            <span className="rounded-full bg-amber-50 px-3 py-1 text-sm text-amber-800">صفحه شما فعلاً نمایش داده نمی‌شود</span>
          )
        }
      />
      <TherapistProfileForm profile={profile} />
    </>
  );
}
