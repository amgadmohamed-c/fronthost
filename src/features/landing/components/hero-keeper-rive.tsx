"use client";

import { Alignment, Fit, Layout, useRive } from "@rive-app/react-canvas";
import { useEffect } from "react";
import type { KeeperApi } from "./hero-keeper";

const TRIGGER = { L: "diveL", R: "diveR", C: "jump" } as const;

/**
 * Rive half of the hero keeper (lazy chunk, landing only). /rive/hero-keeper.riv, state machine `Penalty`,
 * view model `HeroKeeper`: lookX 0-100, diveL / diveR / jump triggers. Source: rive/hero-keeper/generate.py.
 */
export default function HeroKeeperRive({ onReady, onError }: { onReady: (api: KeeperApi) => void; onError: () => void }) {
  const { rive, RiveComponent } = useRive({
    src: "/rive/hero-keeper.riv",
    stateMachine: "Penalty",
    autoplay: true,
    autoBind: true,
    layout: new Layout({ fit: Fit.Contain, alignment: Alignment.BottomCenter }),
    onLoadError: onError,
  });

  useEffect(() => {
    if (!rive) return;
    const vmi = rive.viewModelInstance;
    if (!vmi) return onError();
    const look = vmi.number("lookX");
    onReady({
      dive: (side) => vmi.trigger(TRIGGER[side])?.trigger(),
      look: (x) => {
        if (look) look.value = Math.round(x * 10) / 10;
      },
      reset: () => {},
    });
  }, [rive, onReady, onError]);

  return <RiveComponent className="size-full" aria-hidden />;
}
