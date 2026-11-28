import type { Metadata } from "next";
import Image from "next/image";
import { faNumber } from "@/lib/format";

export const metadata: Metadata = {
  title: "بوم مدل کسب‌وکار",
  description: "بوم مدل کسب‌وکار کانتینوم: مسئله، ارزش پیشنهادی، مشتریان، فعالیت‌ها، تیم و مدل درآمد.",
};

const FILE_BASE = "/canvas/continuum-business-model-canvas";

const downloads = [
  { href: `${FILE_BASE}.pdf`, label: "دانلود PDF", size: "۲۴۶ کیلوبایت", primary: true },
  { href: `${FILE_BASE}.pptx`, label: "دانلود پاورپوینت", size: "۶۷۷ کیلوبایت", primary: false },
];

// Rendered from the PDF (public/canvas/slide-NN.webp, 1920×1080).
const slides = [
  "Continuum — Clinician-in-the-loop AI",
  "The Problem — When Context Breaks, Both Sides Lose",
  "Business Model Canvas — Full Overview",
  "Value Propositions",
  "Early MVP Focus",
  "Customers & Relationships",
  "Key Activities",
  "Founding Team",
  "Key Partners (Seeking)",
  "Business Model & Revenue",
  "Continuum — Enhancing human connection between every session",
];

export default function CanvasPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-14">
      <header className="mb-10 text-center">
        <h1 className="text-3xl font-black sm:text-4xl">بوم مدل کسب‌وکار</h1>
        <p className="mx-auto mt-4 max-w-xl leading-8 text-muted">
          نگاهی به مدل کسب‌وکار کانتینوم؛ از مسئله‌ای که حل می‌کنیم تا مشتریان، تیم و مسیر درآمد.
        </p>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {downloads.map((file) => (
            <a
              key={file.href}
              href={file.href}
              download
              className={`flex items-center gap-2 rounded-full px-6 py-3 font-bold transition ${
                file.primary
                  ? "bg-brand-600 text-white hover:bg-brand-700"
                  : "bg-white text-brand-700 ring-1 ring-line hover:ring-brand-300"
              }`}
            >
              <DownloadIcon />
              {file.label}
              <span className="text-xs font-medium opacity-70">({file.size})</span>
            </a>
          ))}
        </div>
      </header>

      <ol className="space-y-8">
        {slides.map((title, i) => {
          const n = String(i + 1).padStart(2, "0");
          return (
            <li key={n} className="overflow-hidden rounded-3xl bg-white shadow-lg shadow-brand-900/5 ring-1 ring-line">
              <Image
                src={`/canvas/slide-${n}.webp`}
                alt={title}
                width={1920}
                height={1080}
                sizes="(min-width: 1024px) 992px, 100vw"
                loading={i === 0 ? "eager" : "lazy"}
                className="h-auto w-full"
              />
              <p className="border-t border-line px-5 py-3 text-sm text-muted">
                اسلاید {faNumber(i + 1)} از {faNumber(slides.length)}
              </p>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function DownloadIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="size-5" aria-hidden>
      <path d="M12 4v11m0 0-4-4m4 4 4-4M5 19h14" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
