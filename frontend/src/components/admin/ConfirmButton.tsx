"use client";

import { useTransition } from "react";

/** A button that runs a server action only after the user confirms. */
export function ConfirmButton({
  action,
  message,
  className = "text-red-600 hover:bg-red-50",
  children,
}: {
  action: () => Promise<void>;
  message: string;
  /** Colors; red by default, for deleting. */
  className?: string;
  children: React.ReactNode;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        if (window.confirm(message)) startTransition(() => action());
      }}
      className={`rounded-lg px-2.5 py-1.5 disabled:opacity-50 ${className}`}
    >
      {pending ? "…" : children}
    </button>
  );
}
