import type { ButtonHTMLAttributes } from "react";

export const inputClass =
  "w-full rounded-xl border border-line bg-white px-4 py-2.5 outline-none transition placeholder:text-muted/60 focus:border-brand-400 focus:ring-4 focus:ring-brand-100";

export function SubmitButton({
  pending,
  variant = "primary",
  className = "",
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { pending?: boolean; variant?: "primary" | "secondary" }) {
  const styles =
    variant === "primary"
      ? "bg-brand-600 text-white shadow-lg shadow-brand-600/20 hover:bg-brand-700"
      : "bg-white text-ink ring-1 ring-line hover:ring-brand-300";

  return (
    <button
      type="submit"
      disabled={pending}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 font-bold transition disabled:cursor-wait disabled:opacity-60 ${styles} ${className}`}
      {...props}
    >
      {pending && <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />}
      {children}
    </button>
  );
}

export function FieldError({ messages }: { messages?: string[] }) {
  if (!messages?.length) return null;
  return <p className="text-sm text-red-600">{messages.join(" ")}</p>;
}
