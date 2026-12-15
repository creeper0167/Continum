import Link from "next/link";
import { TherapistAvatar } from "@/components/therapists/TherapistAvatar";
import { accentOf } from "@/lib/accents";
import { faNumber } from "@/lib/format";
import type { FeedAuthor, FeedSidebar, TagCount } from "@/lib/types";
import { FollowButton } from "./FollowButton";

const card = "rounded-3xl bg-white p-5 ring-1 ring-line";

/** The viewer's own card, with shortcuts for their role. */
export function MeCard({ me }: { me: FeedSidebar["me"] }) {
  const { therapist } = me;
  const stats = [
    { label: "پست", value: me.postCount, href: therapist && me.canPost ? `/therapists/${encodeURIComponent(therapist.slug)}` : "/panel/therapist/profile" },
    { label: "دنبال‌کننده", value: me.followerCount, href: "/network#followers" },
    { label: "دنبال‌شده", value: me.followingCount, href: "/network" },
  ].filter((s) => s.value !== null);

  const links = therapist
    ? [
        { href: "/panel/therapist", label: "جلسه‌ها و مراجعان", icon: "📊" },
        { href: "/panel/therapist/profile", label: "ویرایش پروفایل", icon: "🪪" },
      ]
    : [
        { href: "/panel/client", label: "جلسه‌های من", icon: "📅" },
        { href: "/panel/client/journal", label: "دفترچه روزانه", icon: "📓" },
      ];

  return (
    <section className={`overflow-hidden ${card} !p-0`}>
      <div className={`h-16 bg-gradient-to-l ${accentOf(therapist?.accent).avatar}`} />
      <div className="-mt-8 flex flex-col items-center px-5 pb-4 text-center">
        <TherapistAvatar name={me.name} photoUrl={therapist?.photoUrl ?? null} accent={therapist?.accent ?? "teal"} className="size-16 text-xl" />
        <p className="mt-2 font-extrabold">{me.name}</p>
        <p className="text-xs text-muted">{therapist?.title ?? "مراجع"}</p>
      </div>
      <dl className="flex justify-around border-y border-line py-3 text-center">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className="flex flex-col-reverse hover:text-brand-700">
            <dt className="text-xs text-muted">{s.label}</dt>
            <dd className="font-extrabold">{faNumber(s.value ?? 0)}</dd>
          </Link>
        ))}
      </dl>
      <nav className="p-2">
        {links.map((l) => (
          <Link key={l.href} href={l.href} className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-muted transition hover:bg-brand-50 hover:text-brand-700">
            <span aria-hidden>{l.icon}</span>
            {l.label}
          </Link>
        ))}
      </nav>
    </section>
  );
}

export function Suggestions({ items, title }: { items: FeedSidebar["suggestions"]; title: string }) {
  if (items.length === 0) return null;
  return (
    <section className={card}>
      <h2 className="font-extrabold">{title}</h2>
      <ul className="mt-4 space-y-4">
        {items.map(({ therapist, specialties }) => (
          <li key={therapist.id}>
            <PersonRow therapist={therapist} note={specialties.slice(0, 2).join("، ") || therapist.title} following={false} />
          </li>
        ))}
      </ul>
      <Link href="/therapists" className="mt-4 block text-center text-sm font-bold text-brand-700 hover:underline">
        همه درمانگران
      </Link>
    </section>
  );
}

export function PersonRow({ therapist, note, following }: { therapist: FeedAuthor; note?: string; following: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <TherapistAvatar name={therapist.fullName} photoUrl={therapist.photoUrl} accent={therapist.accent} className="size-11 text-sm" />
      <div className="min-w-0 flex-1">
        <Link href={`/therapists/${encodeURIComponent(therapist.slug)}`} className="block truncate text-sm font-bold hover:text-brand-700">
          {therapist.fullName}
        </Link>
        <p className="truncate text-xs text-muted">{note ?? therapist.title}</p>
      </div>
      <FollowButton therapistId={therapist.id} name={therapist.fullName} initial={following} className="px-3 py-1 text-xs" />
    </div>
  );
}

export function TopicChips({ topics, active }: { topics: TagCount[]; active?: string }) {
  return topics.map((t) => (
    <Link
      key={t.name}
      href={`/feed?tag=${encodeURIComponent(t.name)}`}
      className={`whitespace-nowrap rounded-full px-3 py-1.5 text-sm transition ${
        t.name === active ? "bg-brand-600 text-white" : "bg-brand-50 text-brand-700 hover:bg-brand-100"
      }`}
    >
      #{t.name}
    </Link>
  ));
}

export function Topics({ topics, active }: { topics: TagCount[]; active?: string }) {
  if (topics.length === 0) return null;
  return (
    <section className={card}>
      <h2 className="font-extrabold">موضوع‌های پرتکرار</h2>
      <div className="mt-4 flex flex-wrap gap-2">
        <TopicChips topics={topics} active={active} />
      </div>
    </section>
  );
}
