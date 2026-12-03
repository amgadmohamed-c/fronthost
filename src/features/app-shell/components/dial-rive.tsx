"use client";

import { Alignment, Fit, Layout, useRive } from "@rive-app/react-canvas";
import { useEffect } from "react";
import type { DialStore } from "./dial-store";

/**
 * Rive half of the dial (lazy chunk). /rive/rotary-dial.riv, state machine `Dial`, view model `Dial`:
 * angle, e0..e9, dragging, click. React owns physics; this only mirrors the store into the view model.
 */
export default function DialRive({ artboard, store, onReady, onError }: { artboard: string; store: DialStore; onReady: () => void; onError: () => void }) {
  const { rive, RiveComponent } = useRive({
    src: "/rive/rotary-dial.riv",
    artboard,
    stateMachines: "Dial",
    autoplay: true,
    autoBind: true,
    layout: new Layout({ fit: Fit.Contain, alignment: Alignment.Center }),
    onLoadError: onError,
  });

  useEffect(() => {
    if (!rive) return;
    const vmi = rive.viewModelInstance;
    if (!vmi) return onError();
    const angle = vmi.number("angle");
    const dragging = vmi.boolean("dragging");
    const emph = Array.from({ length: 10 }, (_, i) => vmi.number(`e${i}`));
    if (!angle) return onError();
    const unsub = store.subscribe((f, event) => {
      angle.value = f.angle;
      if (dragging) dragging.value = f.dragging;
      emph.forEach((p, i) => p && (p.value = f.emph[i] ?? 0));
      if (event === "click") vmi.trigger("click")?.trigger();
    });
    onReady();
    return unsub;
  }, [rive, store, onReady, onError]);

  return <RiveComponent className="absolute inset-0 size-full" aria-hidden />;
}
