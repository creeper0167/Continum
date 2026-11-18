"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Horizontal, snap-scrolling row. In RTL the row starts at the right edge and
 * "next" moves left, which is a negative scrollLeft in modern browsers.
 */
export function TherapistCarousel({ children }: { children: React.ReactNode }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const update = () => {
      const max = track.scrollWidth - track.clientWidth;
      const offset = Math.abs(track.scrollLeft);
      setCanPrev(offset > 4);
      setCanNext(offset < max - 4);
    };

    update();
    track.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      track.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  const scroll = (direction: "next" | "prev") => {
    const track = trackRef.current;
    if (!track) return;
    const amount = track.clientWidth * 0.8;
    track.scrollBy({ left: direction === "next" ? -amount : amount, behavior: "smooth" });
  };

  const arrow =
    "grid size-11 place-items-center rounded-full bg-white text-lg text-ink shadow-md ring-1 ring-line transition hover:text-brand-700 disabled:pointer-events-none disabled:opacity-30";

  return (
    <div className="relative">
      <div className="mb-4 hidden justify-end gap-2 sm:flex">
        <button type="button" aria-label="قبلی" onClick={() => scroll("prev")} disabled={!canPrev} className={arrow}>
          →
        </button>
        <button type="button" aria-label="بعدی" onClick={() => scroll("next")} disabled={!canNext} className={arrow}>
          ←
        </button>
      </div>

      <div
        ref={trackRef}
        className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-5 overflow-x-auto px-4 pt-2 pb-8 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </div>
    </div>
  );
}
