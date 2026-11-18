import type { ReactNode } from "react";
import { appointmentStatusLabels } from "@/lib/format";
import type { AppointmentStatus } from "@/lib/types";

export const panelCard = "rounded-3xl bg-white p-5 ring-1 ring-line sm:p-6";

export function PageTitle({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-extrabold">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function StatusBadge({ status }: { status: AppointmentStatus }) {
  const s = appointmentStatusLabels[status];
  return <span className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${s.className}`}>{s.label}</span>;
}

export function StatCard({ label, value, hint, tone = "brand" }: { label: string; value: string; hint?: string; tone?: "brand" | "amber" | "sky" | "violet" }) {
  const tones = {
    brand: "from-brand-50 text-brand-700",
    amber: "from-amber-50 text-amber-700",
    sky: "from-sky-50 text-sky-700",
    violet: "from-violet-50 text-violet-700",
  };
  return (
    <div className={`rounded-3xl bg-gradient-to-br to-white p-5 ring-1 ring-line ${tones[tone]}`}>
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-2 text-3xl font-extrabold">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

export function EmptyState({ icon, title, children }: { icon: string; title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl bg-surface px-6 py-10 text-center">
      <span aria-hidden className="text-3xl">
        {icon}
      </span>
      <p className="font-bold">{title}</p>
      {children && <div className="text-sm leading-7 text-muted">{children}</div>}
    </div>
  );
}

export function Alert({ tone = "error", children }: { tone?: "error" | "success"; children: ReactNode }) {
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={`mb-4 rounded-2xl px-4 py-3 text-sm ${tone === "error" ? "bg-red-50 text-red-700" : "bg-brand-50 text-brand-800"}`}
    >
      {children}
    </p>
  );
}

export function PanelSkeleton({ className = "h-64" }: { className?: string }) {
  return <div className={`animate-pulse rounded-3xl bg-white ring-1 ring-line ${className}`} />;
}
