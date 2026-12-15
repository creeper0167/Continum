import Link from "next/link";

// Web links, or hashtags that don't continue a word or a path (same rule as the API's Feed.ParseTags).
const TOKEN = /(https?:\/\/[^\s<>«»]+|(?<![\p{L}\p{N}_/#])#[\p{L}\p{M}\p{N}_‌]+)/gu;

/** Plain post text with clickable hashtags and links; line breaks are kept by the parent's `whitespace-pre-line`. */
export function RichText({ text }: { text: string }) {
  // Splitting on one capture group puts the matches at the odd positions.
  return text.split(TOKEN).map((part, i) => {
    if (i % 2 === 0) return part;
    if (part.startsWith("#")) {
      return (
        <Link key={i} href={`/feed?tag=${encodeURIComponent(part.slice(1))}`} className="font-medium text-brand-700 hover:underline">
          {part}
        </Link>
      );
    }
    return (
      <a key={i} href={part} target="_blank" rel="noopener noreferrer nofollow" dir="ltr" className="break-all text-brand-700 underline underline-offset-4">
        {part}
      </a>
    );
  });
}
