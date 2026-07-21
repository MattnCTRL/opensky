"use client";

import * as React from "react";

/**
 * Optimistic like state shared across the components that display it — the
 * heart button and the "N likes" label — keyed by target. Lifting it out of a
 * single component keeps the heart and the count in sync, and (like the
 * previous per-button override) makes an optimistic like persist on frozen
 * infinite-scroll cards until the server-rendered view actually refreshes.
 */

type Entry = { liked: boolean; count: number; base: string };

const entries = new Map<string, Entry>();
const listeners = new Map<string, Set<() => void>>();

function emit(key: string) {
  const set = listeners.get(key);
  if (set) for (const cb of set) cb();
}

export function likeKey(target: "post" | "comment", targetId: string): string {
  return `${target}:${targetId}`;
}

export function setLikeOverride(key: string, entry: Entry) {
  entries.set(key, entry);
  emit(key);
}

export function clearLikeOverride(key: string) {
  if (entries.delete(key)) emit(key);
}

function subscribe(key: string, cb: () => void) {
  let set = listeners.get(key);
  if (!set) {
    set = new Set();
    listeners.set(key, set);
  }
  set.add(cb);
  return () => {
    set.delete(cb);
    if (set.size === 0) listeners.delete(key);
  };
}

/**
 * The current like state for a target. `base` encodes the server truth this
 * render was built from; when the server delivers fresh values (a new base),
 * any stale override is dropped so server truth wins.
 */
export function useLikeState(
  key: string,
  serverLiked: boolean,
  serverCount: number,
): { liked: boolean; count: number } {
  const base = `${serverLiked}:${serverCount}`;
  const sub = React.useCallback((cb: () => void) => subscribe(key, cb), [key]);
  const entry = React.useSyncExternalStore(
    sub,
    () => entries.get(key),
    () => undefined,
  );
  if (entry && entry.base === base) {
    return { liked: entry.liked, count: entry.count };
  }
  return { liked: serverLiked, count: serverCount };
}
