import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AutoRefresh } from "@/components/panel/AutoRefresh";
import { Alert, EmptyState, PanelSkeleton, panelCard } from "@/components/panel/ui";
import { ApiError } from "@/lib/api";
import { faNumber, formatSlot } from "@/lib/format";
import { getSessionTranscript, orError } from "@/lib/user-api";

export const metadata: Metadata = { title: "متن جلسه" };

type Props = PageProps<"/panel/therapist/sessions/[id]/transcript">;

/** "125" → «۰۲:۰۵». */
function offset(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  const h = Math.floor(m / 60);
  const pad = (n: number) => String(n).padStart(2, "0");
  return faNumber(h > 0 ? `${h}:${pad(m % 60)}:${pad(s)}` : `${pad(m)}:${pad(s)}`);
}

export default function TranscriptPage({ params }: Props) {
  return (
    <div className="mx-auto max-w-3xl">
      <Suspense fallback={<PanelSkeleton className="h-[32rem]" />}>
        <Transcript params={params} />
      </Suspense>
    </div>
  );
}

async function Transcript({ params }: { params: Props["params"] }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();

  const transcript = await orError(getSessionTranscript(id));
  if (transcript instanceof ApiError) {
    if (transcript.status === 404) notFound();
    return <p className="rounded-2xl bg-red-50 p-6 text-red-700">{transcript.message}</p>;
  }

  const pending = transcript.status === "recording" || transcript.status === "processing";

  return (
    <>
      {pending && <AutoRefresh seconds={10} />}

      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">متن جلسه با {transcript.clientName}</h1>
          <p className="mt-1 text-sm text-muted">{formatSlot(transcript.startsAt)}</p>
        </div>
        {transcript.status === "ready" && transcript.lines.length > 0 && (
          <a
            href={`/panel/therapist/sessions/${id}/transcript.txt`}
            download
            className="rounded-xl px-4 py-2 text-sm font-bold ring-1 ring-line transition hover:ring-brand-300"
          >
            ⬇️ دریافت فایل متنی
          </a>
        )}
      </div>

      {transcript.status === "recording" && (
        <Alert tone="success">جلسه هنوز در حال ضبط است. متن پس از پایان جلسه آماده می‌شود.</Alert>
      )}
      {transcript.status === "processing" && (
        <Alert tone="success">صدای جلسه در حال تبدیل به متن است؛ این صفحه خودکار به‌روز می‌شود.</Alert>
      )}
      {transcript.error && <Alert>{transcript.error}</Alert>}

      <section className={panelCard}>
        {transcript.lines.length === 0 ? (
          <EmptyState icon="📝" title={pending ? "هنوز متنی آماده نشده است" : "متنی برای این جلسه ثبت نشد"} />
        ) : (
          <ol className="space-y-3">
            {transcript.lines.map((line, i) => {
              const therapist = line.role === "therapist";
              const sameSpeaker = i > 0 && transcript.lines[i - 1].role === line.role;
              return (
                <li key={i} className={`flex flex-col ${therapist ? "items-start" : "items-end"} ${sameSpeaker ? "-mt-1.5" : ""}`}>
                  {!sameSpeaker && (
                    <span className={`mb-1 text-xs font-bold ${therapist ? "text-brand-700" : "text-violet-700"}`}>
                      {therapist ? "درمانگر" : transcript.clientName}
                    </span>
                  )}
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-2.5 leading-8 ${
                      therapist ? "rounded-ss-md bg-brand-50" : "rounded-se-md bg-violet-50"
                    }`}
                  >
                    {line.text}
                    <time className="ms-2 align-middle text-[11px] text-muted" title={`ساعت ${faNumber(line.time)}`}>
                      {offset(line.offsetSeconds)}
                    </time>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <p className="mt-4 text-xs leading-6 text-muted">
        این متن به‌صورت خودکار از صدای جلسه تهیه شده و ممکن است اشتباه داشته باشد. فقط شما به آن دسترسی دارید.
      </p>
      <Link href="/panel/therapist/clients" className="mt-2 inline-block text-sm text-muted hover:text-brand-700">
        → بازگشت به مراجعان
      </Link>
    </>
  );
}
