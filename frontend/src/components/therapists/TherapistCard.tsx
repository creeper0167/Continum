import Link from "next/link";
import { accentOf } from "@/lib/accents";
import { faNumber, formatToman, sessionTypeLabels } from "@/lib/format";
import type { TherapistCard as Therapist } from "@/lib/types";
import { TherapistAvatar } from "./TherapistAvatar";

export function TherapistCard({ therapist, className = "" }: { therapist: Therapist; className?: string }) {
  const accent = accentOf(therapist.accent);
  const href = `/therapists/${encodeURIComponent(therapist.slug)}`;
  const types = [therapist.offersOnline && "online", therapist.offersInPerson && "inPerson"].filter(Boolean) as (
    | "online"
    | "inPerson"
  )[];

  return (
    <article
      className={`group relative flex flex-col rounded-[2rem] bg-gradient-to-b p-6 ring-1 transition duration-300 hover:-translate-y-1.5 hover:shadow-2xl hover:shadow-brand-900/10 ${accent.card} ${className}`}
    >
      <div className="flex items-center gap-4">
        <TherapistAvatar name={therapist.fullName} photoUrl={therapist.photoUrl} accent={therapist.accent} />
        <div className="min-w-0">
          <h3 className="truncate text-lg font-extrabold">
            {/* Stretched link: the whole card opens the profile. */}
            <Link href={href} className="after:absolute after:inset-0 after:rounded-[2rem]">
              {therapist.fullName}
            </Link>
          </h3>
          <p className={`mt-0.5 text-sm font-medium ${accent.text}`}>{therapist.title}</p>
          {therapist.yearsOfExperience > 0 && (
            <p className="mt-1 text-xs text-muted">{faNumber(therapist.yearsOfExperience)} سال سابقه</p>
          )}
        </div>
      </div>

      {therapist.shortBio && <p className="mt-5 line-clamp-2 text-sm leading-7 text-ink/80">{therapist.shortBio}</p>}

      {therapist.specialties.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {therapist.specialties.slice(0, 3).map((s) => (
            <span key={s} className={`rounded-full px-2.5 py-1 text-xs font-medium ring-1 ${accent.chip}`}>
              {s}
            </span>
          ))}
        </div>
      )}

      <div className="mt-auto pt-6">
        <div className="mb-4 flex items-center justify-between text-xs text-muted">
          <span className="flex gap-1.5">
            {types.map((t) => (
              <span key={t} className="rounded-md bg-white/70 px-2 py-0.5">
                {sessionTypeLabels[t]}
              </span>
            ))}
          </span>
          {therapist.sessionFee && <span className="font-bold text-ink">{formatToman(therapist.sessionFee)}</span>}
        </div>

        <Link
          href={`${href}#booking`}
          className={`relative z-10 block rounded-2xl py-3 text-center font-bold text-white shadow-lg transition ${accent.button}`}
        >
          رزرو نوبت
        </Link>
      </div>
    </article>
  );
}

export function TherapistCardSkeleton({ className = "" }: { className?: string }) {
  return (
    <div className={`rounded-[2rem] bg-white p-6 ring-1 ring-line ${className}`}>
      <div className="flex items-center gap-4">
        <div className="size-20 animate-pulse rounded-full bg-brand-50" />
        <div className="flex-1 space-y-2">
          <div className="h-4 w-2/3 animate-pulse rounded bg-brand-50" />
          <div className="h-3 w-1/2 animate-pulse rounded bg-brand-50" />
        </div>
      </div>
      <div className="mt-6 h-12 animate-pulse rounded bg-brand-50" />
      <div className="mt-6 h-11 animate-pulse rounded-2xl bg-brand-50" />
    </div>
  );
}
