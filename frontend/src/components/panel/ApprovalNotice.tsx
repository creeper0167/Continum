import Link from "next/link";
import type { TherapistApproval } from "@/lib/types";

/** Tells a therapist who isn't public yet why, and what they can do meanwhile. */
export function ApprovalNotice({
  approval,
  reason,
  inFeed = false,
}: {
  approval: TherapistApproval;
  reason?: string | null;
  /** Leaves out the link to the feed. */
  inFeed?: boolean;
}) {
  const link = "font-bold underline";

  if (approval === "rejected") {
    return (
      <div role="status" className="mb-4 rounded-2xl bg-red-50 px-5 py-4 text-sm leading-7 text-red-800">
        <p className="font-extrabold">درخواست عضویت شما تأیید نشد</p>
        {reason && <p className="whitespace-pre-line break-words">دلیل: {reason}</p>}
        <Link href="/panel/therapist/application" className={link}>
          اصلاح و ارسال دوباره
        </Link>
      </div>
    );
  }

  if (approval === "pending") {
    return (
      <div role="status" className="mb-4 rounded-2xl bg-amber-50 px-5 py-4 text-sm leading-7 text-amber-900">
        <p className="font-extrabold">درخواست عضویت شما در حال بررسی است</p>
        <p>
          پس از تأیید مدیر سایت می‌توانید پست بگذارید و نوبت بپذیرید. تا آن زمان{" "}
          <Link href="/panel/therapist/profile" className={link}>
            پروفایل خود را کامل کنید
          </Link>
          {!inFeed && (
            <>
              {" "}
              و{" "}
              <Link href="/feed" className={link}>
                نوشته‌های همکاران
              </Link>{" "}
              را بخوانید
            </>
          )}
          .
        </p>
      </div>
    );
  }

  return (
    <p role="status" className="mb-4 rounded-2xl bg-red-50 px-5 py-4 text-sm leading-7 text-red-800">
      صفحه شما فعلاً در سایت نمایش داده نمی‌شود و نمی‌توانید پست بگذارید یا نوبت جدید بپذیرید. برای فعال‌سازی با مدیر سایت تماس بگیرید.
    </p>
  );
}
