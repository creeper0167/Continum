"use client";

import { createContext, use, useEffect, useMemo, useState, type ReactNode } from "react";

/** What the viewer changed since the page data was fetched, by therapist id and post id. */
type Changes = {
  viewer: string | null;
  follows: Record<number, boolean>;
  likes: Record<number, boolean>;
  /** Posts the viewer deleted, so lists kept from an earlier page drop them too. */
  deleted: ReadonlySet<number>;
};

type Social = Changes & {
  setFollow: (therapistId: number, following: boolean) => void;
  setLike: (postId: number, liked: boolean) => void;
  markDeleted: (postId: number) => void;
  setViewer: (viewer: string | null) => void;
};

const none: Changes = { viewer: null, follows: {}, likes: {}, deleted: new Set() };

const SocialContext = createContext<Social | null>(null);

/**
 * Follows and likes show up in several places at once (two posts by one therapist, the suggestions,
 * the profile), so a click anywhere is kept here and updates all of them immediately.
 */
export function SocialProvider({ children }: { children: ReactNode }) {
  const [changes, setChanges] = useState(none);

  const actions = useMemo(
    () => ({
      setFollow: (id: number, value: boolean) => setChanges((c) => ({ ...c, follows: { ...c.follows, [id]: value } })),
      setLike: (id: number, value: boolean) => setChanges((c) => ({ ...c, likes: { ...c.likes, [id]: value } })),
      markDeleted: (id: number) => setChanges((c) => ({ ...c, deleted: new Set(c.deleted).add(id) })),
      // The first viewer keeps a click made before the header had loaded; a different one starts clean.
      setViewer: (viewer: string | null) =>
        setChanges((c) => (c.viewer === viewer ? c : c.viewer === null ? { ...c, viewer } : { ...none, viewer })),
    }),
    [],
  );

  const value = useMemo(() => ({ ...changes, ...actions }), [changes, actions]);
  return <SocialContext value={value}>{children}</SocialContext>;
}

export function useSocial(): Social {
  const social = use(SocialContext);
  if (!social) throw new Error("useSocial must be used inside SocialProvider");
  return social;
}

/** Forgets the changes when someone else signs in on the same browser without a full page load. */
export function SocialViewer({ viewer }: { viewer: string | null }) {
  const { setViewer } = useSocial();
  useEffect(() => setViewer(viewer), [viewer, setViewer]);
  return null;
}
