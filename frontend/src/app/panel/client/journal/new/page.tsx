import type { Metadata } from "next";
import { JournalEditor } from "@/components/panel/JournalEditor";
import { PageTitle } from "@/components/panel/ui";

export const metadata: Metadata = { title: "یادداشت جدید" };

export default function NewEntryPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle title="یادداشت جدید" subtitle="فقط خودتان این یادداشت را می‌بینید" />
      <JournalEditor />
    </div>
  );
}
