import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { API_URL } from "./api";
import type { AvailabilityDay, TherapistCard, TherapistDetail } from "./types";

/**
 * Therapist profiles change rarely, so they are cached and tagged "therapists"
 * (refreshed by admin edits). Availability changes with every booking and is never cached.
 */

export const THERAPISTS_TAG = "therapists";

export async function getTherapists(): Promise<TherapistCard[]> {
  "use cache";
  cacheTag(THERAPISTS_TAG);

  try {
    const res = await fetch(`${API_URL}/api/therapists`);
    if (!res.ok) throw new Error(`API ${res.status}`);
    cacheLife("hours");
    return (await res.json()) as TherapistCard[];
  } catch (error) {
    console.error("getTherapists failed", error);
    cacheLife("seconds");
    return [];
  }
}

export async function getTherapist(slug: string): Promise<TherapistDetail | null> {
  "use cache";
  cacheTag(THERAPISTS_TAG);

  try {
    const res = await fetch(`${API_URL}/api/therapists/${encodeURIComponent(slug)}`);
    if (res.status === 404) {
      cacheLife("minutes");
      return null;
    }
    if (!res.ok) throw new Error(`API ${res.status}`);
    cacheLife("hours");
    return (await res.json()) as TherapistDetail;
  } catch (error) {
    console.error("getTherapist failed", error);
    cacheLife("seconds");
    return null;
  }
}

export async function getTherapistSlugs(): Promise<string[]> {
  "use cache";
  cacheTag(THERAPISTS_TAG);

  try {
    const res = await fetch(`${API_URL}/api/therapists/slugs`);
    if (!res.ok) throw new Error(`API ${res.status}`);
    cacheLife("hours");
    return (await res.json()) as string[];
  } catch (error) {
    console.error("getTherapistSlugs failed", error);
    cacheLife("seconds");
    return [];
  }
}

/** Live availability for the next `days` days. Call only inside a <Suspense> boundary. */
export async function getAvailability(slug: string, days = 14): Promise<AvailabilityDay[] | null> {
  try {
    const res = await fetch(`${API_URL}/api/therapists/${encodeURIComponent(slug)}/availability?days=${days}`, {
      cache: "no-store",
    });
    if (!res.ok) return null;
    return (await res.json()) as AvailabilityDay[];
  } catch {
    return null;
  }
}
