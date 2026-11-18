const dateFormatter = new Intl.DateTimeFormat("fa-IR", {
  year: "numeric",
  month: "long",
  day: "numeric",
});

const shortDateFormatter = new Intl.DateTimeFormat("fa-IR", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Formats an ISO date as a Jalali (Solar Hijri) date, e.g. «۲۶ آبان ۱۴۰۵». */
export function formatDate(iso: string | null | undefined, short = false): string {
  if (!iso) return "—";
  // The API returns UTC timestamps without a zone suffix.
  const date = new Date(/[zZ]|[+-]\d\d:\d\d$/.test(iso) ? iso : `${iso}Z`);
  return (short ? shortDateFormatter : dateFormatter).format(date);
}

/** Converts Latin digits to Persian digits. */
export function faNumber(value: number | string): string {
  return typeof value === "number"
    ? value.toLocaleString("fa-IR")
    : value.replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);
}

export function readingTime(minutes: number): string {
  return `${faNumber(minutes)} دقیقه مطالعه`;
}

const dayFormatter = new Intl.DateTimeFormat("fa-IR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const weekdayFormatter = new Intl.DateTimeFormat("fa-IR", { weekday: "short", timeZone: "UTC" });
const dayNumberFormatter = new Intl.DateTimeFormat("fa-IR", { day: "numeric", month: "short", timeZone: "UTC" });

/** "2026-11-21" → «شنبه ۱ آذر». Dates are clinic-local calendar days, so format them as UTC noon. */
export function formatDay(date: string, part: "full" | "weekday" | "day" = "full"): string {
  const d = new Date(`${date.slice(0, 10)}T12:00:00Z`);
  return (part === "weekday" ? weekdayFormatter : part === "day" ? dayNumberFormatter : dayFormatter).format(d);
}

/** "2026-11-21T10:00" → «شنبه ۱ آذر، ساعت ۱۰:۰۰». */
export function formatSlot(startsAt: string): string {
  return `${formatDay(startsAt)}، ساعت ${faNumber(startsAt.slice(11, 16))}`;
}

export function formatToman(amount: number): string {
  return `${amount.toLocaleString("fa-IR")} تومان`;
}

export const dayNames: Record<string, string> = {
  saturday: "شنبه",
  sunday: "یکشنبه",
  monday: "دوشنبه",
  tuesday: "سه‌شنبه",
  wednesday: "چهارشنبه",
  thursday: "پنجشنبه",
  friday: "جمعه",
};

/** Persian week order, Saturday first. */
export const persianWeek = ["saturday", "sunday", "monday", "tuesday", "wednesday", "thursday", "friday"] as const;

export const sessionTypeLabels = { online: "آنلاین", inPerson: "حضوری" } as const;
