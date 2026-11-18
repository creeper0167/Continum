import type { Metadata } from "next";
import { Suspense } from "react";
import { TherapistCard, TherapistCardSkeleton } from "@/components/therapists/TherapistCard";
import { getTherapists } from "@/lib/therapists";

export const metadata: Metadata = {
  title: "درمانگران",
  description: "با روان‌شناسان و مشاوران همکار کانتینوم آشنا شوید و آنلاین نوبت بگیرید.",
};

export default function TherapistsPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-14">
      <header className="mb-12 text-center">
        <h1 className="text-3xl font-black sm:text-4xl">درمانگران</h1>
        <p className="mx-auto mt-4 max-w-xl leading-8 text-muted">
          درمانگر مناسب خود را انتخاب کنید و در چند قدم ساده نوبت بگیرید.
        </p>
      </header>

      <Suspense
        fallback={
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }, (_, i) => (
              <TherapistCardSkeleton key={i} />
            ))}
          </div>
        }
      >
        <TherapistGrid />
      </Suspense>
    </div>
  );
}

async function TherapistGrid() {
  const therapists = await getTherapists();

  if (therapists.length === 0) {
    return <p className="rounded-3xl bg-white p-12 text-center text-muted">هنوز درمانگری معرفی نشده است.</p>;
  }

  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {therapists.map((therapist) => (
        <TherapistCard key={therapist.id} therapist={therapist} />
      ))}
    </div>
  );
}
