"use client";

import { useSyncExternalStore, type CSSProperties } from "react";

/** Inline style for CSS stagger (`.stagger` / `.draw-lines` read --i). */
export const stagger = (i: number): CSSProperties => ({ ["--i" as string]: i });

const query = "(prefers-reduced-motion: reduce)";
const subscribe = (cb: () => void) => {
  const mql = window.matchMedia(query);
  mql.addEventListener("change", cb);
  return () => mql.removeEventListener("change", cb);
};

/** For JS-driven motion only; CSS motion is already neutralised globally in base.css. */
export function useReducedMotion() {
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false);
}
