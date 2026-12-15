import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { PersonRow } from "@/components/feed/Sidebar";
import { EmptyState, PanelSkeleton } from "@/components/panel/ui";
import { ApiError } from "@/lib/api";
import { getConnections } from "@/lib/feed";
import { faNumber } from "@/lib/format";
import type { Connection } from "@/lib/types";
import { orError } from "@/lib/user-api";
import { getUserSession } from "@/lib/user-session";

export const metadata: Metadata = { title: "شبکه من", robots: { index: false } };

export default function NetworkPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 pt-10">
      <h1 className="mb-6 text-2xl font-extrabold">شبکه من</h1>
      <Suspense fallback={<PanelSkeleton />}>
        <Network />
      </Suspense>
    </div>
  );
}

async function Network() {
  const [session, connections] = await Promise.all([getUserSession(), orError(getConnections())]);
  if (connections instanceof ApiError) return <p className="rounded-2xl bg-red-50 p-6 text-red-700">{connections.message}</p>;

  const { following, followers, clientFollowerCount } = connections;
  const isTherapist = session?.role === "therapist";

  return (
    <div className={`grid items-start gap-6 ${isTherapist ? "md:grid-cols-2" : ""}`}>
      <People
        id="following"
        title="دنبال‌شده‌ها"
        people={following}
        empty={
          <EmptyState icon="🌱" title="هنوز کسی را دنبال نمی‌کنید">
            <Link href="/therapists" className="font-bold text-brand-700 hover:underline">
              آشنایی با درمانگران
            </Link>
          </EmptyState>
        }
      />
      {isTherapist && (
        <People
          id="followers"
          title="دنبال‌کننده‌ها"
          people={followers}
          note={
            clientFollowerCount > 0 &&
            `و ${faNumber(clientFollowerCount)} مراجع. برای حفظ حریم خصوصی، نام مراجعان نمایش داده نمی‌شود.`
          }
          empty={clientFollowerCount === 0 && <EmptyState icon="👋" title="هنوز دنبال‌کننده‌ای ندارید">با انتشار پست دیده می‌شوید.</EmptyState>}
        />
      )}
    </div>
  );
}

function People({ id, title, people, note, empty }: { id: string; title: string; people: Connection[]; note?: ReactNode; empty: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 rounded-3xl bg-white p-5 ring-1 ring-line sm:p-6">
      <h2 className="mb-4 font-extrabold">
        {title} {people.length > 0 && <span className="text-muted">({faNumber(people.length)})</span>}
      </h2>
      {people.length === 0 ? (
        empty
      ) : (
        <ul className="space-y-4">
          {people.map((c) => (
            <li key={c.therapist.id}>
              <PersonRow therapist={c.therapist} following={c.isFollowing} />
            </li>
          ))}
        </ul>
      )}
      {note && <p className="mt-4 text-sm leading-7 text-muted">{note}</p>}
    </section>
  );
}
