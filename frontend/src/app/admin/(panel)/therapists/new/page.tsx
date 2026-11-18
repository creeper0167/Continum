import type { Metadata } from "next";
import { TherapistEditor } from "@/components/admin/TherapistEditor";

export const metadata: Metadata = { title: "درمانگر جدید" };

export default function NewTherapistPage() {
  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="mb-6 text-2xl font-extrabold">درمانگر جدید</h1>
      <TherapistEditor />
    </div>
  );
}
