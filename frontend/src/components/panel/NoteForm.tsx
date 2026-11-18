"use client";

import { useActionState, useState } from "react";
import { addClientNote, type AccountFormState } from "@/app/panel/actions";
import { FieldError, SubmitButton } from "@/components/admin/ui";

/** Adds a private therapist note about a client. */
export function NoteForm({ clientId }: { clientId: number }) {
  const [state, action, pending] = useActionState<AccountFormState, FormData>(addClientNote.bind(null, clientId), {});
  const [content, setContent] = useState("");
  const [handled, setHandled] = useState(state);

  // Clear the box once a note is saved (adjusting state during render when the action result changes).
  if (state !== handled) {
    setHandled(state);
    if (state.message) setContent("");
  }

  return (
    <form action={action} className="space-y-2">
      <textarea
        name="content"
        value={content}
        onChange={(e) => setContent(e.target.value)}
        rows={3}
        maxLength={4000}
        required
        placeholder="یادداشت خصوصی درباره روند درمان… (مراجع این یادداشت‌ها را نمی‌بیند)"
        className="w-full resize-y rounded-xl border border-line bg-white px-4 py-2.5 leading-7 outline-none transition placeholder:text-muted/60 focus:border-brand-400 focus:ring-4 focus:ring-brand-100"
      />
      <FieldError messages={state.fieldErrors?.content ?? (state.error ? [state.error] : undefined)} />
      <SubmitButton pending={pending} disabled={pending || !content.trim()}>
        ثبت یادداشت
      </SubmitButton>
    </form>
  );
}
