"use client";

import { Alignment, Fit, Layout, useRive, type ViewModelInstance } from "@rive-app/react-canvas";
import { useEffect, useRef } from "react";
import { useKeeper } from "./keeper-store";

const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));

/**
 * Rive runtime half of the mascot (lazy chunk). Drives the `Keeper` view model of /rive/keeper.riv
 * (state machine `Login`): lookX 0-100, isTyping, isHiding, isPeeking, success/fail triggers.
 */
export default function KeeperRive({ onError }: { onError: () => void }) {
  const keeper = useKeeper();
  const { rive, RiveComponent } = useRive({
    src: "/rive/keeper.riv",
    stateMachines: "Login",
    autoplay: true,
    autoBind: true,
    layout: new Layout({ fit: Fit.Contain, alignment: Alignment.BottomCenter }),
    onLoadError: onError,
  });
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!rive) return;
    const vmi: ViewModelInstance | null = rive.viewModelInstance;
    if (!vmi) return onError();
    const look = vmi.number("lookX");
    const typing = vmi.boolean("isTyping");
    const hiding = vmi.boolean("isHiding");
    const peeking = vmi.boolean("isPeeking");

    let pointerX: number | null = null;
    let current = 50;
    let target = 50;
    let raf = 0;
    const aim = () => {
      const x = keeper.get().focusX ?? pointerX;
      const el = wrap.current;
      if (x === null || !el) return (target = 50);
      const r = el.getBoundingClientRect();
      target = 50 + clamp((x - (r.left + r.width / 2)) / 380, -1, 1) * 50;
    };
    const loop = () => {
      current += (target - current) * 0.14;
      if (look) look.value = Math.round(current * 10) / 10;
      raf = Math.abs(target - current) > 0.05 ? requestAnimationFrame(loop) : 0;
    };
    const kick = () => {
      aim();
      if (!raf) raf = requestAnimationFrame(loop);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      pointerX = e.clientX;
      kick();
    };
    const unsub = keeper.subscribe((s, reaction) => {
      if (typing) typing.value = s.typing;
      if (hiding) hiding.value = s.hiding;
      if (peeking) peeking.value = s.peeking;
      if (reaction) vmi.trigger(reaction)?.trigger();
      kick();
    });
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      unsub();
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(raf);
    };
  }, [rive, keeper, onError]);

  return (
    <div ref={wrap} className="size-full">
      <RiveComponent className="size-full" aria-hidden />
    </div>
  );
}
