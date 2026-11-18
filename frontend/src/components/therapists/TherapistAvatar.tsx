import { accentOf } from "@/lib/accents";

/** Photo when available, otherwise initials on the therapist's accent gradient. */
export function TherapistAvatar({
  name,
  photoUrl,
  accent,
  className = "size-20 text-2xl",
}: {
  name: string;
  photoUrl: string | null;
  accent: string;
  className?: string;
}) {
  const initials = name
    .replace(/^دکتر\s+/, "")
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("‌");

  if (photoUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={photoUrl} alt={name} className={`${className} shrink-0 rounded-full object-cover ring-4 ring-white`} />;
  }

  return (
    <span
      aria-hidden="true"
      className={`${className} grid shrink-0 place-items-center rounded-full bg-gradient-to-br font-black text-white ring-4 ring-white ${accentOf(accent).avatar}`}
    >
      {initials}
    </span>
  );
}
