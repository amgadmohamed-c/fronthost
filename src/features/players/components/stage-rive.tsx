"use client";

import { Alignment, Fit, Layout, useRive } from "@rive-app/react-canvas";
import { useEffect, useRef } from "react";

export interface StageSignals {
  position: string;
  rating: number;
  /** increments on every roster swap; dir picks the next/prev trigger */
  swap: { n: number; dir: 1 | -1 };
  /** increments on every confirmed signing */
  sign: number;
}

/**
 * Rive half of the market stage (lazy chunk). /rive/market-stage.riv, state machine `Stage`,
 * view model `Stage`: position (string), rating (0-10), next / prev / sign triggers.
 */
export default function StageRive({ signals, onReady, onError }: { signals: StageSignals; onReady: () => void; onError: () => void }) {
  const { rive, RiveComponent } = useRive({
    src: "/rive/market-stage.riv",
    stateMachines: "Stage",
    autoplay: true,
    autoBind: true,
    layout: new Layout({ fit: Fit.Cover, alignment: Alignment.BottomCenter }),
    onLoadError: onError,
  });
  const seen = useRef({ swap: signals.swap.n, sign: signals.sign });

  useEffect(() => {
    if (!rive) return;
    if (!rive.viewModelInstance) return onError();
    onReady();
  }, [rive, onReady, onError]);

  useEffect(() => {
    const vmi = rive?.viewModelInstance;
    if (!vmi) return;
    const pos = vmi.string("position");
    const rating = vmi.number("rating");
    if (pos) pos.value = signals.position;
    if (rating) rating.value = signals.rating;
    if (signals.swap.n !== seen.current.swap) vmi.trigger(signals.swap.dir > 0 ? "next" : "prev")?.trigger();
    if (signals.sign !== seen.current.sign) vmi.trigger("sign")?.trigger();
    seen.current = { swap: signals.swap.n, sign: signals.sign };
  }, [rive, signals]);

  return <RiveComponent className="absolute inset-0 size-full" aria-hidden />;
}
