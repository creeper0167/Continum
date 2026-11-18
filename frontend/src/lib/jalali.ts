/**
 * Jalali (Solar Hijri) month helpers built on Intl's Persian calendar.
 * Days are clinic-local calendar dates as "yyyy-MM-dd" strings, handled at UTC noon to avoid zone shifts.
 */

const partsFormatter = new Intl.DateTimeFormat("en-US-u-ca-persian-nu-latn", {
  year: "numeric",
  month: "numeric",
  day: "numeric",
  timeZone: "UTC",
});
const monthNameFormatter = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { month: "long", timeZone: "UTC" });
const yearFormatter = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { year: "numeric", timeZone: "UTC" });
const dayNumberFormatter = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { day: "numeric", timeZone: "UTC" });

const noon = (iso: string) => new Date(`${iso.slice(0, 10)}T12:00:00Z`);

export function isIsoDay(value: string | undefined): value is string {
  return !!value && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(noon(value).getTime());
}

export function addDays(iso: string, days: number): string {
  const d = noon(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function jalaliParts(iso: string): { year: number; month: number; day: number } {
  const parts = partsFormatter.formatToParts(noon(iso));
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return { year: get("year"), month: get("month"), day: get("day") };
}

/** Column in a Saturday-first week (0 = Saturday … 6 = Friday). */
export function weekColumn(iso: string): number {
  return (noon(iso).getUTCDay() + 1) % 7;
}

export function dayNumber(iso: string): string {
  return dayNumberFormatter.format(noon(iso));
}

export type JalaliMonth = {
  /** Gregorian ISO dates of every day in the Jalali month. */
  days: string[];
  first: string;
  last: string;
  label: string;
  prev: string;
  next: string;
};

/**
 * Resolves calendar search params: ?day selects a day (and its month), ?month picks a month.
 * The selected day defaults to today when it falls in the shown month, otherwise the 1st.
 */
export function calendarState(monthParam: string | undefined, dayParam: string | undefined, today: string) {
  const month = jalaliMonth(isIsoDay(dayParam) ? dayParam : isIsoDay(monthParam) ? monthParam : today);
  const inMonth = (d: string | undefined): d is string => isIsoDay(d) && d >= month.first && d <= month.last;
  const selected = inMonth(dayParam) ? dayParam : inMonth(today) ? today : month.first;
  return { month, selected };
}

/** The Jalali month that contains the given day. */
export function jalaliMonth(iso: string): JalaliMonth {
  const { month, day } = jalaliParts(iso);
  const first = addDays(iso, 1 - day);
  const days = [first];
  for (let d = addDays(first, 1); jalaliParts(d).month === month; d = addDays(d, 1)) days.push(d);
  const last = days[days.length - 1];
  return {
    days,
    first,
    last,
    // «آذر ۱۴۰۵»: month name first, as written in Persian.
    label: `${monthNameFormatter.format(noon(first))} ${yearFormatter.format(noon(first)).replace(/[^۰-۹\d]/g, "")}`,
    prev: addDays(first, -1),
    next: addDays(last, 1),
  };
}
