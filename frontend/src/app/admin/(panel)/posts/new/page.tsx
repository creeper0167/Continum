import type { Metadata } from "next";
import { PostEditor } from "@/components/admin/PostEditor";

export const metadata: Metadata = { title: "نوشته جدید" };

export default function NewPostPage() {
  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="mb-6 text-2xl font-extrabold">نوشته جدید</h1>
      <PostEditor />
    </div>
  );
}
