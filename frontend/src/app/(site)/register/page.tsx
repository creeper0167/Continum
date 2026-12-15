import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCard } from "@/components/account/AuthCard";
import { SignUpForm } from "@/components/account/SignUpForm";

export const metadata: Metadata = { title: "ثبت‌نام", robots: { index: false } };

export default function RegisterPage() {
  return (
    <AuthCard title="ساخت حساب مراجع" subtitle="نوشته‌های درمانگران را بخوانید، درمانگر خود را انتخاب کنید و نوبت بگیرید. نام شما به کسی نشان داده نمی‌شود مگر درمانگری که با او نوبت می‌گیرید.">
      <Suspense>
        <SignUpForm />
      </Suspense>
    </AuthCard>
  );
}
