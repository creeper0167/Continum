import type { ReactNode } from "react";
import { Logo } from "@/components/site/Logo";

export function AuthCard({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="grid place-items-center bg-gradient-to-br from-brand-50 via-surface to-accent-100 px-4 py-14 sm:py-20">
      <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl shadow-brand-900/5 ring-1 ring-line sm:p-8">
        <div className="mb-7 flex flex-col items-center gap-3 text-center">
          <Logo className="size-11" />
          <h1 className="text-xl font-extrabold">{title}</h1>
          <p className="text-sm leading-6 text-muted">{subtitle}</p>
        </div>
        {children}
      </div>
    </div>
  );
}
