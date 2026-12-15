import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ConsentForm, PasswordForm, ProfileForm } from "@/components/panel/SettingsForms";
import { PageTitle, PanelSkeleton, panelCard } from "@/components/panel/ui";
import { ApiError } from "@/lib/api";
import { formatDate, formatPhone } from "@/lib/format";
import { getProfile, orError } from "@/lib/user-api";

export const metadata: Metadata = { title: "تنظیمات حساب" };

export default function SettingsPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle title="تنظیمات حساب" />
      <Suspense fallback={<PanelSkeleton className="h-96" />}>
        <Settings />
      </Suspense>
    </div>
  );
}

async function Settings() {
  const profile = await orError(getProfile());
  if (profile instanceof ApiError) return <p className="rounded-2xl bg-red-50 p-6 text-red-700">{profile.message}</p>;

  return (
    <div className="space-y-5">
      <div className={`${panelCard} grid gap-4 text-sm sm:grid-cols-3`}>
        <div>
          <p className="text-muted">نوع حساب</p>
          <p className="mt-1 font-bold">{profile.role === "therapist" ? "درمانگر" : "مراجع"}</p>
        </div>
        <div>
          <p className="text-muted">شماره موبایل</p>
          <p className="mt-1 font-bold" dir="ltr">
            {formatPhone(profile.phone)}
          </p>
        </div>
        <div>
          <p className="text-muted">عضویت از</p>
          <p className="mt-1 font-bold">{formatDate(profile.memberSince)}</p>
        </div>
      </div>

      {profile.role === "client" ? (
        <>
          <ProfileForm fullName={profile.fullName} />
          <ConsentForm consent={profile.transcriptionConsent ?? false} />
        </>
      ) : (
        <p className="rounded-2xl bg-sky-50 px-4 py-3 text-sm leading-7 text-sky-800">
          صفحه عمومی خود را از{" "}
          <Link href="/panel/therapist/profile" className="font-bold underline">
            پروفایل من
          </Link>{" "}
          ویرایش کنید. نام و عنوان تخصصی را مدیر سایت تغییر می‌دهد.
        </p>
      )}
      <PasswordForm />
    </div>
  );
}
