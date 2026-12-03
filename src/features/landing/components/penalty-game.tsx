"use client";

import { Check, RotateCcw, X } from "lucide-react";
import dynamic from "next/dynamic";
import { useCallback, useRef, useState } from "react";
import { cn } from "@/shared/lib/cn";
import { useReducedMotion } from "@/shared/motion";
import { ball, claim, releaseBall, restingOn } from "./ball-store";
import { BallStop } from "./ball-journey";
import { gsap, MOTION, useGSAP } from "./gsap";
import { KeeperFigure, type KeeperApi, type Side } from "./hero-keeper";

// Rive runtime + .riv load only on /, after hydration; the SVG keeper covers until then.
const HeroKeeperRive = dynamic(() => import("./hero-keeper-rive"), { ssr: false });

type Pt = { x: number; y: number };
type Outcome = "goal" | "save" | "post" | "bar" | "wide" | "over";

/** Stage units (viewBox 600 x 520): goal mouth x 60..540, crossbar y 100, goal line y 275; penalty spot below. */
const VB = { w: 600, h: 520 };
const M = { x0: 60, x1: 540, y0: 100, y1: 275 };
const SPOT: Pt = { x: 300, y: 462 };
const ROUND = 5;
const PRESETS: { label: string; at: Pt }[] = [
  { label: "Left", at: { x: 128, y: 196 } },
  { label: "Middle", at: { x: 300, y: 150 } },
  { label: "Right", at: { x: 472, y: 196 } },
];
const WORD: Record<Outcome, string> = { goal: "GOAL!", save: "Saved!", post: "Off the post!", bar: "Off the bar!", wide: "Wide!", over: "Over the bar!" };
const NET_X = Array.from({ length: 15 }, (_, i) => 112 + i * 25);
const NET_Y = [96, 118, 140, 162, 184, 206, 228, 250];

const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));
const ctrl = (t: Pt): Pt => ({ x: (SPOT.x + t.x) / 2, y: Math.min(SPOT.y, t.y) - 60 - Math.abs(t.x - SPOT.x) * 0.12 });
const bez = (t: Pt, k: number): Pt => {
  const c = ctrl(t);
  const a = (1 - k) * (1 - k);
  const b = 2 * (1 - k) * k;
  return { x: a * SPOT.x + b * c.x + k * k * t.x, y: a * SPOT.y + b * c.y + k * k * t.y };
};
const arcD = (t: Pt) => {
  const c = ctrl(t);
  return `M${SPOT.x} ${SPOT.y} Q${c.x.toFixed(1)} ${c.y.toFixed(1)} ${t.x.toFixed(1)} ${t.y.toFixed(1)}`;
};

function resolve(t: Pt, dive: Side): Outcome {
  const u = (t.x - M.x0) / (M.x1 - M.x0);
  const v = (t.y - M.y0) / (M.y1 - M.y0);
  if (v < -0.07) return "over";
  if (u < -0.03 || u > 1.03) return "wide";
  if (u < 0.03 || u > 0.97) return "post";
  if (v < 0.04) return "bar";
  const topCorner = v < 0.3 && (u < 0.17 || u > 0.83);
  const reach = dive === "L" ? u > 0.04 && u < 0.43 : dive === "R" ? u > 0.57 && u < 0.96 : u > 0.33 && u < 0.67;
  return reach && !topCorner ? "save" : "goal";
}
const guess = (): Side => {
  const r = Math.random();
  return r < 0.38 ? "L" : r < 0.62 ? "C" : "R";
};
const verdict = (g: number) =>
  g === ROUND ? "Perfect five. The keeper's in bits." : g >= 3 ? "Cool head from the spot." : g >= 1 ? "The keeper had your number." : "Back to training.";

/**
 * Hero signature: take five penalties. Aim with the mouse (arc + reticle) and click, swipe up from the ball,
 * tap the goal, or use the Left / Middle / Right buttons (keyboard + screen readers). The keeper (Rive,
 * lazy; SVG stand-in) guesses a side. The ball is the landing's journey ball: shots only offset it.
 */
export function PenaltyGame() {
  const root = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [shots, setShots] = useState<Outcome[]>([]);
  const [riveOn, setRiveOn] = useState(false);
  const [riveFailed, setRiveFailed] = useState(false);
  const shotsRef = useRef<Outcome[]>([]);
  const rive = useRef<KeeperApi | null>(null);
  const svgKeeper = useRef<KeeperApi | null>(null);
  const figure = useRef<SVGGElement>(null);
  const actions = useRef<{ shoot: (t: Pt) => void; reset: () => void } | null>(null);
  const keeper = () => rive.current ?? svgKeeper.current;

  const onRiveReady = useCallback((api: KeeperApi) => {
    rive.current = api;
    setRiveOn(true);
  }, []);
  const onRiveError = useCallback(() => {
    rive.current = null;
    setRiveOn(false);
    setRiveFailed(true);
  }, []);

  useGSAP(
    (_, contextSafe) => {
      const el = root.current!;
      const stage = el.querySelector<HTMLElement>(".pg-stage")!;
      const svg = stage.querySelector<SVGSVGElement>("svg")!;
      const arc = svg.querySelector<SVGPathElement>(".pg-arc")!;
      const reticle = svg.querySelector<SVGGElement>(".pg-reticle")!;
      const landed = svg.querySelector<SVGGElement>(".pg-landed")!;
      const motion = () => window.matchMedia(MOTION).matches;
      let flight: gsap.core.Timeline | null = null;
      let pending: Outcome | null = null;
      let busy = false;

      // SVG stand-in keeper: same dive story as the .riv, with GSAP
      const fig = figure.current!;
      svgKeeper.current = {
        dive: contextSafe!((side: Side, instant?: boolean) => {
          const s = side === "L" ? -1 : side === "R" ? 1 : 0;
          const pose = s ? { x: s * 150, y: 22, rotation: s * 76 } : { x: 0, y: -42, rotation: 0 };
          gsap.killTweensOf(fig);
          if (instant) return void gsap.set(fig, { ...pose, svgOrigin: "300 198" });
          gsap
            .timeline()
            .to(fig, { ...pose, svgOrigin: "300 198", duration: s ? 0.32 : 0.26, ease: "power3.out" })
            .to(fig, { x: 0, y: 0, rotation: 0, svgOrigin: "300 198", duration: 0.5, ease: "power2.inOut" }, "+=0.85");
        }),
        look: () => {},
        reset: contextSafe!(() => void gsap.set(fig, { x: 0, y: 0, rotation: 0, svgOrigin: "300 198" })),
      };

      const toUnits = (e: PointerEvent): Pt => {
        const r = svg.getBoundingClientRect();
        return { x: ((e.clientX - r.left) * VB.w) / r.width, y: ((e.clientY - r.top) * VB.h) / r.height };
      };
      const clampTarget = (t: Pt): Pt => ({ x: clamp(t.x, 4, VB.w - 4), y: clamp(t.y, 28, M.y1 - 8) });
      const aim = (t: Pt | null) => {
        if (!t || busy || shotsRef.current.length >= ROUND) {
          gsap.set([arc, reticle], { autoAlpha: 0 });
          return;
        }
        const c = clampTarget(t);
        arc.setAttribute("d", arcD(c));
        reticle.setAttribute("transform", `translate(${c.x.toFixed(1)} ${c.y.toFixed(1)})`);
        gsap.set([arc, reticle], { autoAlpha: 1 });
        keeper()?.look(clamp(((c.x - M.x0) / (M.x1 - M.x0)) * 100, 0, 100));
      };

      const record = (o: Outcome) => {
        shotsRef.current = [...shotsRef.current, o];
        setShots(shotsRef.current);
      };
      const settle = () => {
        if (pending) record(pending);
        pending = null;
        busy = false;
        if (ball.owner) ball.owner = null;
      };
      const release = contextSafe!(() => {
        flight?.kill();
        flight = null;
        gsap.to(ball, { ox: 0, oy: 0, os: 1, orot: 0, go: 1, duration: 0.35, ease: "power2.out", overwrite: "auto" });
        if (pending) record(pending);
        pending = null;
        busy = false;
      });

      const shoot = contextSafe!((raw: Pt) => {
        if (busy || shotsRef.current.length >= ROUND || !restingOn("hero")) return;
        const t = clampTarget(raw);
        const side = guess();
        const outcome = resolve(t, side);
        const k = stage.getBoundingClientRect().width / VB.w;
        busy = true;
        pending = outcome;
        aim(null);
        gsap.set(landed, { autoAlpha: 0 });

        if (!motion()) {
          keeper()?.dive(side, true);
          const end = outcome === "save" ? { x: t.x + (t.x < SPOT.x ? -70 : 70), y: t.y + 90 } : t;
          landed.setAttribute("transform", `translate(${end.x.toFixed(1)} ${end.y.toFixed(1)})`);
          gsap.set(landed, { autoAlpha: 1 });
          return settle();
        }

        keeper()?.reset();
        gsap.delayedCall(0.06, () => keeper()?.dive(side));
        claim(release);
        const off = (p: Pt) => ({ ox: (p.x - SPOT.x) * k, oy: (p.y - SPOT.y) * k });
        const prog = { k: 0 };
        const dir = t.x < SPOT.x ? -1 : 1;
        flight = gsap.timeline({ onComplete: () => void ((flight = null), settle()) });
        flight.to(prog, {
          k: 1,
          duration: 0.6,
          ease: "power1.out",
          onUpdate: () => {
            const p = bez(t, prog.k);
            Object.assign(ball, off(p), { os: 1 - 0.52 * prog.k, orot: prog.k * 900 });
          },
        });
        flight.call(() => {
          pending = null;
          record(outcome);
        });
        if (outcome === "goal") {
          flight
            .to(ball, { ...off({ x: t.x + (t.x - SPOT.x) * 0.04, y: t.y - 16 }), os: 0.4, duration: 0.18, ease: "power2.out" })
            .to(".pg-net", { scaleY: 0.94, scaleX: 1.03, svgOrigin: "300 70", duration: 0.1, ease: "power2.out" }, "<")
            .to(".pg-net", { scaleY: 1, scaleX: 1, svgOrigin: "300 70", duration: 0.9, ease: "elastic.out(1, 0.3)" })
            .to(".pg-net-v", { keyframes: { x: [0, 4, -3, 2, 0] }, duration: 0.7, stagger: { each: 0.02, from: "center" }, ease: "none" }, "<-0.05");
        } else if (outcome === "save") {
          flight.to(ball, { ...off({ x: t.x + dir * 120, y: Math.min(VB.h, t.y + 170) }), os: 0.75, orot: "+=540", duration: 0.55, ease: "power2.out" });
        } else if (outcome === "post" || outcome === "bar") {
          flight
            .to(ball, { ...off({ x: t.x - dir * 50, y: t.y + 190 }), os: 0.8, orot: "-=420", duration: 0.55, ease: "power2.out" })
            .to(".pg-frame", { keyframes: { x: [0, 3, -2.5, 1.5, 0] }, duration: 0.4, ease: "none" }, "<");
        } else {
          flight.to(ball, { ...off({ x: t.x + (t.x - SPOT.x) * 0.3, y: t.y + (t.y - SPOT.y) * 0.3 }), os: 0.32, go: 0, duration: 0.35, ease: "power1.out" });
        }
        flight
          .to(ball, { go: 0, duration: 0.2 }, "+=0.75")
          .set(ball, { ox: 0, oy: 0, os: 1, orot: 0 })
          .to(ball, { go: 1, duration: 0.3, ease: "power2.out" });
      });

      const reset = contextSafe!(() => {
        if (ball.owner) releaseBall();
        flight?.kill();
        flight = null;
        pending = null;
        busy = false;
        gsap.set(ball, { ox: 0, oy: 0, os: 1, orot: 0, go: 1 });
        gsap.set(landed, { autoAlpha: 0 });
        keeper()?.reset();
        shotsRef.current = [];
        setShots([]);
      });
      actions.current = { shoot, reset };

      // pointer: mouse aims on hover + clicks; touch swipes up from the ball or taps the goal
      let drag: { id: number; start: Pt; t: Pt | null } | null = null;
      let down: { x: number; y: number } | null = null;
      const swipeTarget = (start: Pt, p: Pt): Pt | null => {
        const dx = p.x - start.x;
        const dy = p.y - start.y;
        const len = Math.hypot(dx, dy);
        if (dy > -12 || len < 24) return null;
        const x = SPOT.x + dx * ((SPOT.y - 190) / -dy);
        const y = M.y1 - 8 - clamp((len - 30) / 220, 0, 1.15) * 200;
        return { x, y };
      };
      const onDown = (e: PointerEvent) => {
        if ((e.target as Element).closest("button")) return;
        if ((e.target as Element).closest(".pg-ballzone")) {
          drag = { id: e.pointerId, start: toUnits(e), t: null };
          (e.target as Element).setPointerCapture?.(e.pointerId);
          return;
        }
        down = { x: e.clientX, y: e.clientY };
      };
      const onMove = (e: PointerEvent) => {
        if (drag && e.pointerId === drag.id) {
          drag.t = swipeTarget(drag.start, toUnits(e));
          aim(drag.t);
          return;
        }
        if (e.pointerType === "mouse") aim(toUnits(e).y < 330 ? toUnits(e) : null);
      };
      const onUp = (e: PointerEvent) => {
        if (drag && e.pointerId === drag.id) {
          const t = drag.t;
          drag = null;
          aim(null);
          if (t) shoot(t);
          return;
        }
        if (!down) return;
        const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
        down = null;
        const p = toUnits(e);
        if (moved < 10 && p.y < 330) shoot(p);
      };
      const onLeave = () => aim(null);
      stage.addEventListener("pointerdown", onDown);
      stage.addEventListener("pointermove", onMove);
      stage.addEventListener("pointerup", onUp);
      stage.addEventListener("pointercancel", () => ((drag = null), (down = null), aim(null)));
      stage.addEventListener("pointerleave", onLeave);
      return () => {
        stage.removeEventListener("pointerdown", onDown);
        stage.removeEventListener("pointermove", onMove);
        stage.removeEventListener("pointerup", onUp);
        stage.removeEventListener("pointerleave", onLeave);
        if (ball.owner) releaseBall();
        actions.current = null;
        svgKeeper.current = null;
      };
    },
    { scope: root },
  );

  const goals = shots.filter((s) => s === "goal").length;
  const last = shots.at(-1);
  const done = shots.length >= ROUND;
  const line = "hero-line";

  return (
    <div ref={root} className="w-full max-w-[600px] justify-self-center lg:justify-self-end">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <p className="font-display text-sm font-semibold tabular-nums">
            Goals {goals}/{ROUND}
          </p>
          <ol className="flex gap-1.5" aria-label="Shots">
            {Array.from({ length: ROUND }, (_, i) => {
              const s = shots[i];
              return (
                <li
                  key={i}
                  className={cn(
                    "flex size-5 items-center justify-center rounded-full",
                    !s && "border border-dashed border-white/35",
                    s === "goal" && "bg-night-accent text-night",
                    s && s !== "goal" && "border border-white/40 text-white/80",
                  )}
                >
                  {s === "goal" ? <Check aria-hidden className="size-3" strokeWidth={3} /> : s ? <X aria-hidden className="size-3" strokeWidth={3} /> : null}
                  <span className="sr-only">{s ? `Shot ${i + 1}: ${WORD[s]}` : `Shot ${i + 1}: not taken`}</span>
                </li>
              );
            })}
          </ol>
        </div>
        <button
          type="button"
          onClick={() => actions.current?.reset()}
          disabled={!shots.length}
          className="inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[0.8125rem] font-semibold text-white/75 transition-colors duration-(--dur-quick) hover:bg-white/10 hover:text-white disabled:pointer-events-none disabled:opacity-40"
        >
          <RotateCcw aria-hidden className="size-3.5" /> Reset
        </button>
      </div>

      <div className="pg-stage relative mt-2 cursor-crosshair touch-pan-y select-none" style={{ aspectRatio: `${VB.w} / ${VB.h}` }}>
        <svg aria-hidden viewBox={`0 0 ${VB.w} ${VB.h}`} className="absolute inset-0 size-full overflow-visible">
          <g className="js-pre" fill="none" stroke="#fff" strokeOpacity="0.2" strokeWidth="2" vectorEffect="non-scaling-stroke">
            <path className={line} d="M0 275 H600" />
            <path className={line} d="M150 275 L118 338 H482 L450 275" />
            <path className={line} d="M42 275 L-6 505 H606 L558 275" />
            <path className={line} d="M244 505 Q300 540 356 505" />
          </g>
          <circle cx={SPOT.x} cy={SPOT.y + 16} r="3" fill="#fff" fillOpacity="0.35" />
          <g className="pg-net" stroke="#fff" strokeOpacity="0.16" strokeWidth="1.25">
            {NET_X.map((x) => (
              <line key={x} className="pg-net-v" x1={x} y1="86" x2={x} y2="262" />
            ))}
            {NET_Y.map((y) => (
              <line key={y} x1="100" y1={y} x2="500" y2={y} />
            ))}
            <path d="M60 100 L100 80 H500 L540 100 M60 275 L100 262 M540 275 L500 262 M100 80 V262 M500 80 V262" fill="none" />
          </g>
          <KeeperFigure ref={figure} hidden={riveOn} />
          <path className={cn("pg-frame js-pre", line)} d="M60 275 V100 H540 V275" fill="none" stroke="#fff" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
          <path className="pg-arc invisible" d={arcD({ x: 300, y: 160 })} fill="none" stroke="#fff" strokeOpacity="0.7" strokeWidth="2.5" strokeDasharray="1 9" strokeLinecap="round" />
          <g className="pg-reticle invisible" transform="translate(300 160)" stroke="var(--color-night-accent)" strokeWidth="2.5" fill="none">
            <circle r="15" />
            <path d="M0 -24 V-9 M0 9 V24 M-24 0 H-9 M9 0 H24" strokeLinecap="round" />
          </g>
          <g className="pg-landed invisible">
            <circle r="12" fill="#fff" stroke="var(--color-night)" strokeWidth="2.5" />
            <circle r="4" fill="var(--color-night)" />
          </g>
        </svg>

        {!reduced && !riveFailed && (
          <div className="pointer-events-none absolute top-[12.5%] left-[10%] aspect-[720/320] w-[80%]">
            <HeroKeeperRive onReady={onRiveReady} onError={onRiveError} />
          </div>
        )}

        <div aria-live="polite" className="pointer-events-none absolute inset-x-0 top-0 flex justify-center">
          {done ? (
            <p key="done" className="animate-pop rounded-full bg-night/80 px-4 py-1.5 text-center text-sm font-semibold">
              {goals} of {ROUND}. {verdict(goals)}
            </p>
          ) : last ? (
            <p
              key={shots.length}
              className={cn("animate-pop font-display text-[clamp(1.5rem,4vw,2.75rem)] leading-none font-bold tracking-[-0.03em]", last === "goal" ? "text-night-accent" : "text-white")}
            >
              {WORD[last]}
            </p>
          ) : null}
        </div>

        <BallStop id="hero" className="absolute w-[max(28px,7%)] -translate-x-1/2 -translate-y-1/2" style={{ left: "50%", top: `${(SPOT.y / VB.h) * 100}%` }} />
        <div aria-hidden className="pg-ballzone absolute top-[74%] left-[34%] h-[26%] w-[32%] cursor-grab touch-none" />
      </div>

      <div className="mt-2 flex items-center gap-3">
        <div role="group" aria-label="Take a penalty" className="grid flex-1 grid-cols-3 gap-1 rounded-full bg-white/[0.07] p-1">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              disabled={done}
              onClick={() => actions.current?.shoot({ x: p.at.x + (Math.random() - 0.5) * 30, y: p.at.y + (Math.random() - 0.5) * 30 })}
              className="h-9 rounded-full text-[0.8125rem] font-semibold text-white/80 transition-colors duration-(--dur-quick) hover:bg-white/10 hover:text-white disabled:opacity-40"
            >
              <span className="sr-only">Shoot </span>
              {p.label}
            </button>
          ))}
        </div>
        {done && (
          <button
            type="button"
            onClick={() => actions.current?.reset()}
            className="h-11 shrink-0 rounded-full bg-white px-4 text-sm font-semibold text-night transition-transform duration-(--dur-quick) active:scale-[0.97]"
          >
            Play again
          </button>
        )}
      </div>
      <p className="mt-2 text-[0.8125rem] text-white/50">
        <span className="[@media(hover:none)]:hidden">Aim at the goal and click to shoot.</span>
        <span className="hidden [@media(hover:none)]:inline">Swipe up from the ball, or tap where you want it.</span>
      </p>
    </div>
  );
}
