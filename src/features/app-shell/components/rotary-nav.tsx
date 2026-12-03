"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState, type CSSProperties, type FocusEvent, type KeyboardEvent } from "react";
import { cn } from "@/shared/lib/cn";
import { useReducedMotion } from "@/shared/motion";
import { clamp, DIAL, DIAL_PHYSICS as P, emphasis, itemOffset, rubber, stepRad, type DialOrientation } from "../domain/dial";
import { hrefFor, type NavItem } from "../domain/nav";
import { DialFallback } from "./dial-fallback";
import { createDialStore } from "./dial-store";

// Rive runtime + .riv load after hydration, only for the visible dial; the SVG twin shows until then.
const DialRive = dynamic(() => import("./dial-rive"), { ssr: false, loading: () => null });

const RIVE_SLOTS = 10;
const emphAll = (angle: number, count: number, reach: number) =>
  Array.from({ length: RIVE_SLOTS }, (_, i) => (i < count ? emphasis(i, angle, reach) : 0));

interface Props {
  leagueId: string;
  items: NavItem[];
  /** index of the current route in `items`, -1 when the route is not on the dial */
  activeIndex: number;
  orientation: DialOrientation;
  /** only the visible dial runs physics and loads Rive */
  live: boolean;
  className?: string;
  style?: CSSProperties;
}

/**
 * League navigation as a rotary dial. Drag/flick (momentum + snap), mouse wheel, click, or keyboard
 * (arrows preview, Enter opens, Home/End, Escape returns). Snapping after a gesture navigates.
 * The canvas is decoration: the real control is the <nav> of Links laid over the wheel.
 */
export function RotaryNav({ leagueId, items, activeIndex, orientation, live, className, style }: Props) {
  const router = useRouter();
  const reduced = useReducedMotion();
  const g = DIAL[orientation];
  const max = items.length - 1;
  const start = activeIndex >= 0 ? activeIndex : 0;
  const hintId = useId();

  const [initial] = useState(start);
  const [store] = useState(() => createDialStore({ angle: start, emph: emphAll(start, items.length, g.reach), dragging: false }));
  const [display, setDisplay] = useState(start);
  const [focusIndex, setFocusIndex] = useState(start);
  const [prevActive, setPrevActive] = useState(activeIndex);
  if (prevActive !== activeIndex) {
    setPrevActive(activeIndex);
    if (activeIndex >= 0) setFocusIndex(activeIndex);
  }
  const [rive, setRive] = useState<"loading" | "ready" | "failed">("loading");
  const onReady = useCallback(() => setRive("ready"), []);
  const onError = useCallback(() => setRive("failed"), []);
  const riveOn = live && !reduced && rive !== "failed";
  const riveReady = riveOn && rive === "ready";

  const wrap = useRef<HTMLDivElement>(null);
  const links = useRef<(HTMLAnchorElement | null)[]>([]);
  const api = useRef<{ setTarget: (t: number, commit: boolean) => void } | null>(null);
  const latest = useRef({ leagueId, items, activeIndex, reduced });
  useEffect(() => {
    latest.current = { leagueId, items, activeIndex, reduced };
  });

  // The engine: spring physics, pointer drag with flick, wheel. Writes DOM + store directly (no re-render per frame).
  useEffect(() => {
    const el = wrap.current;
    if (!el || !live) return;
    const step = stepRad(orientation);
    const s = { angle: latest.current.activeIndex >= 0 ? latest.current.activeIndex : 0, vel: 0, target: 0, dragging: false, commit: false, raf: 0, last: 0, shown: -1 };
    s.target = s.angle;
    let settleT = 0;
    let wheelAcc = 0;
    let suppressClick = false;
    let drag: { id: number; x: number; y: number; th: number; acc: number; start: number; moved: boolean; samples: [number, number][] } | null = null;

    const paint = () => {
      const emph = emphAll(s.angle, max + 1, g.reach);
      links.current.forEach((a, i) => {
        if (!a) return;
        const { fx, fy } = itemOffset(orientation, i, s.angle);
        a.style.setProperty("--fx", fx.toFixed(4));
        a.style.setProperty("--fy", fy.toFixed(4));
        a.style.setProperty("--e", emph[i]!.toFixed(3));
        a.style.pointerEvents = emph[i]! < 0.12 ? "none" : "";
      });
      const shown = clamp(Math.round(s.angle), 0, max);
      const crossed = s.shown !== -1 && shown !== s.shown;
      if (shown !== s.shown) {
        s.shown = shown;
        setDisplay(shown);
      }
      store.set({ angle: s.angle, emph, dragging: s.dragging }, crossed ? "click" : undefined);
    };
    const navigate = () => {
      const L = latest.current;
      const item = L.items[s.target];
      if (s.commit && item && s.target !== L.activeIndex) router.push(hrefFor(L.leagueId, item.segment));
      s.commit = false;
    };
    const tick = (now: number) => {
      const dt = s.last ? Math.min(0.034, (now - s.last) / 1000) : 1 / 60;
      s.last = now;
      if (!s.dragging) {
        if (latest.current.reduced) {
          s.angle = s.target;
          s.vel = 0;
        } else {
          const c = 2 * Math.sqrt(P.stiffness) * P.damping;
          s.vel += (-P.stiffness * (s.angle - s.target) - c * s.vel) * dt;
          s.angle += s.vel * dt;
        }
      }
      if (!s.dragging && Math.abs(s.angle - s.target) < 0.002 && Math.abs(s.vel) < 0.02) {
        s.angle = s.target;
        s.vel = 0;
        paint();
        s.raf = 0;
        s.last = 0;
        settleT = window.setTimeout(navigate, P.settleDelayMs);
        return;
      }
      paint();
      s.raf = requestAnimationFrame(tick);
    };
    const kick = () => {
      clearTimeout(settleT);
      if (!s.raf) s.raf = requestAnimationFrame(tick);
    };
    api.current = {
      setTarget(t, commit) {
        if (s.dragging) return;
        s.target = clamp(t, 0, max);
        s.commit = commit;
        kick();
      },
    };

    const theta = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2));
    };
    const onDown = (e: PointerEvent) => {
      suppressClick = false;
      if (e.button !== 0 || !e.isPrimary) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, th: theta(e), acc: 0, start: s.angle, moved: false, samples: [] };
    };
    const onMove = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.moved) {
        if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < P.dragThreshold) return;
        drag.moved = true;
        drag.start = s.angle;
        drag.th = theta(e);
        s.dragging = true;
        s.vel = 0;
        el.setPointerCapture(e.pointerId);
      }
      const th = theta(e);
      let d = th - drag.th;
      if (d > Math.PI) d -= 2 * Math.PI;
      if (d < -Math.PI) d += 2 * Math.PI;
      drag.th = th;
      drag.acc += d;
      const raw = drag.start - drag.acc / step;
      s.angle = rubber(raw, max);
      const now = performance.now();
      drag.samples.push([now, raw]);
      while (drag.samples.length > 2 && now - drag.samples[0]![0] > 90) drag.samples.shift();
      kick();
    };
    const release = (e: PointerEvent, cancelled: boolean) => {
      if (!drag || e.pointerId !== drag.id) return;
      const d = drag;
      drag = null;
      if (!d.moved) return;
      s.dragging = false;
      suppressClick = true;
      let v = 0;
      const first = d.samples[0];
      const last = d.samples[d.samples.length - 1];
      if (!cancelled && first && last && last[0] > first[0] && performance.now() - last[0] < 80) v = (last[1] - first[1]) / ((last[0] - first[0]) / 1000);
      s.vel = latest.current.reduced ? 0 : clamp(v, -30, 30);
      s.target = clamp(Math.round(clamp(s.angle, 0, max) + s.vel * P.flick), 0, max);
      s.commit = !cancelled;
      kick();
    };
    const onUp = (e: PointerEvent) => release(e, false);
    const onCancel = (e: PointerEvent) => release(e, true);
    const onClick = (e: MouseEvent) => {
      if (!suppressClick) return;
      suppressClick = false;
      e.preventDefault();
      e.stopPropagation();
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const d = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      wheelAcc += e.deltaMode === 1 ? d * 33 : d;
      if (Math.abs(wheelAcc) < P.wheelStep) return;
      const next = clamp(s.target + Math.sign(wheelAcc), 0, max);
      wheelAcc = 0;
      if (next === s.target) return;
      s.target = next;
      s.commit = true;
      kick();
    };

    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onCancel);
    el.addEventListener("click", onClick, true);
    el.addEventListener("wheel", onWheel, { passive: false });
    paint();
    return () => {
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onCancel);
      el.removeEventListener("click", onClick, true);
      el.removeEventListener("wheel", onWheel);
      cancelAnimationFrame(s.raf);
      clearTimeout(settleT);
      api.current = null;
    };
  }, [live, orientation, max, g.reach, store, router]);

  // The route owns the resting position (link clicks, back/forward, header links).
  useEffect(() => {
    if (activeIndex >= 0) api.current?.setTarget(activeIndex, false);
  }, [activeIndex]);

  const onKeyDown = (e: KeyboardEvent<HTMLUListElement>) => {
    const delta: Record<string, number> = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
    let next: number | null = null;
    if (e.key in delta) next = clamp(focusIndex + delta[e.key]!, 0, max);
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = max;
    else if (e.key === "Escape" && activeIndex >= 0) next = activeIndex;
    if (next === null) return;
    e.preventDefault();
    setFocusIndex(next);
    links.current[next]?.focus({ preventScroll: true });
    api.current?.setTarget(next, false);
  };
  const onBlur = (e: FocusEvent<HTMLElement>) => {
    if (e.currentTarget.contains(e.relatedTarget as Node | null) || activeIndex < 0) return;
    setFocusIndex(activeIndex);
    api.current?.setTarget(activeIndex, false);
  };

  const side = orientation === "side";
  const current = items[display];

  return (
    <div className={className} style={style} data-dial={riveReady ? "rive" : "static"}>
      <div
        ref={wrap}
        className="absolute size-(--s) touch-none rounded-full select-none [-webkit-tap-highlight-color:transparent]"
        style={
          side
            ? { ["--s" as string]: "min(600px, calc(100dvh - 120px))", left: "calc(252px - var(--s) * 0.99333)", top: "calc(50% - var(--s) / 2)" }
            : { ["--s" as string]: "440px", left: "calc(50% - 220px)", bottom: "calc(-338px + env(safe-area-inset-bottom))" }
        }
      >
        <DialFallback orientation={orientation} store={store} items={items.length} />
        {riveOn && (
          <div className={cn("absolute inset-0 transition-opacity duration-(--dur-standard)", riveReady ? "opacity-100" : "opacity-0")}>
            <DialRive artboard={g.artboard} store={store} onReady={onReady} onError={onError} />
          </div>
        )}
        {!side && current && (
          <p
            aria-hidden
            className="pointer-events-none absolute left-1/2 flex -translate-x-1/2 items-center gap-1.5 text-[0.75rem] font-semibold whitespace-nowrap text-primary"
            style={{ top: `calc(50% - ${(g.ring / DIAL.size).toFixed(4)} * var(--s) + 30px)` }}
          >
            {current.short ?? current.label}
            {!current.ready && <span className="font-medium text-subtle">Soon</span>}
          </p>
        )}
        <nav aria-label="League" onBlur={onBlur}>
          <p id={hintId} className="sr-only">
            League sections dial. Arrow keys turn it, Enter opens the section.
          </p>
          <ul onKeyDown={onKeyDown} aria-describedby={hintId}>
            {items.map((item, i) => {
              const { fx, fy } = itemOffset(orientation, i, initial);
              const isActive = i === activeIndex;
              const isShown = i === display;
              return (
                <li key={item.segment}>
                  <Link
                    ref={(a) => {
                      links.current[i] = a;
                    }}
                    href={hrefFor(leagueId, item.segment)}
                    aria-current={isActive ? "page" : undefined}
                    tabIndex={i === focusIndex ? 0 : -1}
                    onFocus={() => setFocusIndex(i)}
                    draggable={false}
                    className="absolute top-1/2 left-1/2 flex h-12 items-center rounded-full outline-offset-0 will-change-transform"
                    style={{
                      ["--fx" as string]: fx.toFixed(4),
                      ["--fy" as string]: fy.toFixed(4),
                      ["--e" as string]: emphasis(i, initial, g.reach).toFixed(3),
                      transform: "translate(calc(var(--fx) * var(--s) - 24px), calc(var(--fy) * var(--s) - 24px))",
                    }}
                  >
                    <span aria-hidden className={cn("flex size-12 shrink-0 items-center justify-center", isShown ? "text-primary" : "text-muted")}>
                      {!riveReady && <item.Icon className="size-[22px] [opacity:var(--e)] [transform:scale(calc(0.62+var(--e)*0.62))]" strokeWidth={isShown ? 2.3 : 2} />}
                    </span>
                    <span
                      className={
                        side
                          ? cn(
                              "flex items-center gap-1.5 pr-3 text-sm whitespace-nowrap [opacity:calc(var(--e)*1.5-0.2)]",
                              isShown ? "font-semibold text-primary" : "font-medium text-muted",
                            )
                          : "sr-only"
                      }
                    >
                      {item.short ?? item.label}
                      {!item.ready && <span className="text-[0.6875rem] font-medium text-subtle">Soon</span>}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </div>
  );
}
