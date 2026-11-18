import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCard } from "@/components/account/AuthCard";
import { SignInForm } from "@/components/account/SignInForm";

export const metadata: Metadata = { title: "ورود", robots: { index: false } };

export default function LoginPage() {
  return (
    <AuthCard title="ورود به حساب کاربری" subtitle="مراجعان و درمانگران از اینجا وارد پنل خود می‌شوند">
      <Suspense>
        <SignInForm />
      </Suspense>
    </AuthCard>
  );
}
