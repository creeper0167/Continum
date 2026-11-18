import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/admin/LoginForm";
import { Logo } from "@/components/site/Logo";

export const metadata: Metadata = {
  title: "ورود به پنل مدیریت",
  robots: { index: false },
};

export default function LoginPage() {
  return (
    <main className="grid flex-1 place-items-center bg-gradient-to-br from-brand-50 via-surface to-accent-100 px-4 py-16">
      <div className="w-full max-w-sm rounded-3xl bg-white p-8 shadow-xl shadow-brand-900/5 ring-1 ring-line">
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          <Logo className="size-12" />
          <h1 className="text-xl font-extrabold">ورود به پنل مدیریت</h1>
          <p className="text-sm text-muted">برای مدیریت وبلاگ وارد شوید</p>
        </div>
        <Suspense>
          <LoginForm />
        </Suspense>
      </div>
    </main>
  );
}
