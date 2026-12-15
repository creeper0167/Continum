"use client";

import { useState, useTransition } from "react";
import { setFollowing } from "@/app/(site)/feed/actions";
import { useSocial } from "./SocialProvider";

export function FollowButton({
  therapistId,
  name,
  initial,
  className = "px-4 py-1.5 text-sm",
}: {
  therapistId: number;
  name: string;
  initial: boolean;
  className?: string;
}) {
  const { follows, setFollow } = useSocial();
  const following = follows[therapistId] ?? initial;
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();

  const toggle = () => {
    const next = !following;
    setFailed(false);
    setFollow(therapistId, next);
    startTransition(async () => {
      const { error } = await setFollowing(therapistId, next);
      if (error) {
        setFollow(therapistId, !next);
        setFailed(true);
      }
    });
  };

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending}
      aria-pressed={following}
      aria-label={following ? `لغو دنبال کردن ${name}` : `دنبال کردن ${name}`}
      className={`shrink-0 whitespace-nowrap rounded-full font-bold transition ${className} ${
        following
          ? "bg-white text-muted ring-1 ring-line hover:text-red-600 hover:ring-red-200"
          : "bg-brand-600 text-white hover:bg-brand-700"
      }`}
    >
      {failed ? "خطا، دوباره" : following ? "دنبال می‌کنید" : "دنبال کردن"}
    </button>
  );
}
