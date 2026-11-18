import "server-only";
import { connection } from "next/server";

/** Today's date ("yyyy-MM-dd") in the clinic's time zone, read at request time. */
export async function clinicToday(timeZone = "Asia/Tehran"): Promise<string> {
  await connection();
  return new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", timeZone }).format(new Date());
}
