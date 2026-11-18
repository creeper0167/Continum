import type { Accent } from "./types";

type AccentStyle = {
  label: string;
  /** Bright card background */
  card: string;
  /** Avatar gradient */
  avatar: string;
  /** Chips on the card */
  chip: string;
  /** Primary button */
  button: string;
  /** Small swatch in the admin picker */
  swatch: string;
  /** Text accent */
  text: string;
};

// Full class names are spelled out so Tailwind can find them.
export const accents: Record<Accent, AccentStyle> = {
  teal: {
    label: "فیروزه‌ای",
    card: "from-teal-100 via-emerald-50 to-white ring-teal-200/70",
    avatar: "from-teal-400 to-emerald-500",
    chip: "bg-white/80 text-teal-800 ring-teal-200",
    button: "bg-teal-600 hover:bg-teal-700 shadow-teal-600/25",
    swatch: "bg-teal-400",
    text: "text-teal-700",
  },
  sky: {
    label: "آبی",
    card: "from-sky-100 via-cyan-50 to-white ring-sky-200/70",
    avatar: "from-sky-400 to-blue-500",
    chip: "bg-white/80 text-sky-800 ring-sky-200",
    button: "bg-sky-600 hover:bg-sky-700 shadow-sky-600/25",
    swatch: "bg-sky-400",
    text: "text-sky-700",
  },
  violet: {
    label: "بنفش",
    card: "from-violet-100 via-fuchsia-50 to-white ring-violet-200/70",
    avatar: "from-violet-400 to-fuchsia-500",
    chip: "bg-white/80 text-violet-800 ring-violet-200",
    button: "bg-violet-600 hover:bg-violet-700 shadow-violet-600/25",
    swatch: "bg-violet-400",
    text: "text-violet-700",
  },
  rose: {
    label: "صورتی",
    card: "from-rose-100 via-pink-50 to-white ring-rose-200/70",
    avatar: "from-rose-400 to-pink-500",
    chip: "bg-white/80 text-rose-800 ring-rose-200",
    button: "bg-rose-600 hover:bg-rose-700 shadow-rose-600/25",
    swatch: "bg-rose-400",
    text: "text-rose-700",
  },
  amber: {
    label: "کهربایی",
    card: "from-amber-100 via-yellow-50 to-white ring-amber-200/70",
    avatar: "from-amber-400 to-orange-500",
    chip: "bg-white/80 text-amber-800 ring-amber-200",
    button: "bg-amber-600 hover:bg-amber-700 shadow-amber-600/25",
    swatch: "bg-amber-400",
    text: "text-amber-700",
  },
  lime: {
    label: "سبز روشن",
    card: "from-lime-100 via-green-50 to-white ring-lime-200/70",
    avatar: "from-lime-400 to-green-500",
    chip: "bg-white/80 text-lime-800 ring-lime-200",
    button: "bg-lime-600 hover:bg-lime-700 shadow-lime-600/25",
    swatch: "bg-lime-400",
    text: "text-lime-700",
  },
};

export function accentOf(accent: string | undefined): AccentStyle {
  return accents[(accent as Accent) in accents ? (accent as Accent) : "teal"];
}
