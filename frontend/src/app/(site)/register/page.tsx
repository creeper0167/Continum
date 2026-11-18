import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCard } from "@/components/account/AuthCard";
import { SignUpForm } from "@/components/account/SignUpForm";

export const metadata: Metadata = { title: "ثبت‌نام", robots: { index: false } };

export default function RegisterPage() {
  return (
    <AuthCard title="ساخت حساب مراجع" subtitle="با ساخت حساب می‌توانید نوبت رزرو کنید، جلسات خود را ببینید و دفترچه روزانه داشته باشید">
      <Suspense>
        <SignUpForm />
      </Suspense>
    </AuthCard>
  );
}
