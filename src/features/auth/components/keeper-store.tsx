"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

/** What the auth forms tell the goalkeeper. `focusX` is the caret's screen x while typing (null = follow the mouse). */
export interface KeeperSignals {
  typing: boolean;
  hiding: boolean;
  peeking: boolean;
  focusX: number | null;
}
export type KeeperReaction = "success" | "fail";

type Listener = (s: KeeperSignals, reaction?: KeeperReaction) => void;

/** Tiny external store: form events never re-render the form or the canvas. */
export function createKeeperStore() {
  let state: KeeperSignals = { typing: false, hiding: false, peeking: false, focusX: null };
  const listeners = new Set<Listener>();
  return {
    get: () => state,
    set(patch: Partial<KeeperSignals>) {
      state = { ...state, ...patch };
      listeners.forEach((l) => l(state));
    },
    fire(reaction: KeeperReaction) {
      listeners.forEach((l) => l(state, reaction));
    },
    subscribe(l: Listener) {
      listeners.add(l);
      return () => void listeners.delete(l);
    },
  };
}
export type KeeperStore = ReturnType<typeof createKeeperStore>;

const KeeperContext = createContext<KeeperStore | null>(null);
const noop = createKeeperStore();

export function KeeperProvider({ children }: { children: ReactNode }) {
  const [store] = useState(createKeeperStore);
  return <KeeperContext.Provider value={store}>{children}</KeeperContext.Provider>;
}

export const useKeeper = () => useContext(KeeperContext) ?? noop;

let measureCtx: CanvasRenderingContext2D | null = null;
/** Screen x of the caret in a text input (email inputs have no selection API, so the end of the value). */
export function caretScreenX(input: HTMLInputElement) {
  measureCtx ??= document.createElement("canvas").getContext("2d");
  const cs = getComputedStyle(input);
  const r = input.getBoundingClientRect();
  let end = input.value.length;
  try {
    end = input.selectionStart ?? end;
  } catch {
    /* email inputs throw in some engines */
  }
  if (!measureCtx) return r.left + r.width / 2;
  measureCtx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  const w = measureCtx.measureText(input.value.slice(0, end)).width;
  return Math.min(r.right, r.left + parseFloat(cs.paddingLeft) + w - input.scrollLeft);
}
