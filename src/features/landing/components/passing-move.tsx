"use client";

import { useRef } from "react";
import { BallStop } from "./ball-journey";
import { gsap, MOTION, useGSAP } from "./gsap";

const NODES = [
  { x: 110, y: 300, pts: 1, label: "Pass" },
  { x: 320, y: 130, pts: 1, label: "Pass" },
  { x: 520, y: 270, pts: 2, label: "Key pass" },
  { x: 730, y: 120, pts: 3, label: "Assist" },
  { x: 930, y: 210, pts: 5, label: "Goal" },
];
const SEGS = [
  "M110 300 C170 210 240 150 320 130",
  "M320 130 C400 110 460 240 520 270",
  "M520 270 C590 305 660 150 730 120",
  "M730 120 C800 90 900 150 930 210",
];
const FULL = `M110 300 ${SEGS.map((s) => s.replace(/^M\S+ \S+ /, "")).join(" ")}`;
const TOTAL = NODES.reduce((n, p) => n + p.pts, 0);
// timeline times when the ball reaches each node
const AT = NODES.map((_, i) => (i === 0 ? 0 : 0.3 + i));

/** Chapter 2: the ball plays a dotted passing move (BallJourney follows `.pm-track-*` on this timeline's time); the tally ticks up per touch. */
export function PassingMove() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION, () => {
        const el = root.current!;
        const tally = el.querySelector<HTMLElement>(".pm-tally")!;
        const last = el.querySelector<HTMLElement>(".pm-last")!;
        const nodes = gsap.utils.toArray<HTMLElement>(".pm-node", el);
        let shown = -1;
        const sync = (time: number) => {
          let idx = -1;
          AT.forEach((t, i) => time >= t + 0.02 && (idx = i));
          if (idx === shown) return;
          shown = idx;
          const sum = NODES.slice(0, idx + 1).reduce((n, p) => n + p.pts, 0);
          tally.textContent = String(sum);
          last.textContent = idx < 0 ? "Waiting for the first touch" : `${NODES[idx]!.label} +${NODES[idx]!.pts}`;
          gsap.fromTo(tally, { scale: 1.14 }, { scale: 1, duration: 0.45, ease: "back.out(3)", overwrite: true });
        };

        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: { id: "pm", trigger: el.querySelector(".pm-strip"), start: "top 85%", end: "bottom 35%", scrub: 0.6 },
          onUpdate: () => sync(tl.time()),
        });
        tl.fromTo(nodes[0]!, { scale: 0, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.3, ease: "back.out(2.5)" }, 0);
        tl.set(nodes.slice(1), { scale: 0, autoAlpha: 0 }, 0);
        SEGS.forEach((_, i) => {
          const at = 0.3 + i;
          tl.fromTo(`.pm-seg-${i}`, { drawSVG: "0%" }, { drawSVG: "100%", duration: 1 }, at)
            .fromTo(nodes[i + 1]!, { scale: 0, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.3, ease: "back.out(2.5)", immediateRender: false }, at + 1);
        });
        tl.fromTo(".pm-net", { scaleX: 1 }, { scaleX: 1.25, duration: 0.12, yoyo: true, repeat: 1, ease: "power2.out" }, 4.3).to({}, { duration: 0.4 });
        sync(0);
        return () => {
          tally.textContent = String(TOTAL);
          last.textContent = "Goal +5";
        };
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} data-ball-section="pm" aria-labelledby="pm-title" className="mx-auto max-w-[1280px] px-4 py-24 sm:px-8 lg:py-32">
      <div className="grid grid-cols-1 items-end gap-8 lg:grid-cols-[minmax(0,1fr)_auto]">
        <div>
          <p className="text-[0.8125rem] font-semibold tracking-[0.1em] text-primary uppercase">Chapter 2</p>
          <h2 id="pm-title" className="mt-3 text-[clamp(2.5rem,6vw,4.5rem)] leading-[0.95] font-bold tracking-[-0.04em]">Every pass, every point.</h2>
          <p className="mt-5 max-w-[46ch] text-lg text-muted">
            Your players score for what they actually do on Sunday: passes, chances, assists and goals. Captains count double.
          </p>
        </div>
        <div className="panel min-w-56 p-5" aria-live="off">
          <p className="text-[0.75rem] font-medium tracking-[0.06em] text-muted uppercase">This move</p>
          <p className="mt-1 flex items-baseline gap-2">
            <span className="pm-tally inline-block origin-left font-display text-6xl leading-none font-bold tracking-[-0.04em] tabular-nums">{TOTAL}</span>
            <span className="text-muted">pts</span>
          </p>
          <p className="pm-last mt-2 text-sm font-semibold text-primary">Goal +5</p>
        </div>
      </div>

      <div className="pm-strip relative mt-12 overflow-hidden rounded-panel border border-pitch-line bg-pitch" style={{ aspectRatio: "1000 / 420" }}>
        <svg aria-hidden viewBox="0 0 1000 420" className="absolute inset-0 h-full w-full">
          <g fill="none" stroke="var(--color-pitch-line)" strokeWidth="2">
            <rect x="16" y="16" width="968" height="388" rx="4" />
            <line x1="500" y1="16" x2="500" y2="404" />
            <circle cx="500" cy="210" r="62" />
            <rect x="836" y="100" width="148" height="220" />
            <rect x="936" y="160" width="48" height="100" />
          </g>
          <g className="pm-net" style={{ transformOrigin: "984px 210px" }} fill="none" stroke="var(--color-muted)" strokeOpacity="0.6" strokeWidth="1.5">
            <rect x="984" y="178" width="14" height="64" />
            {[190, 202, 214, 226].map((y) => (
              <line key={y} x1="984" y1={y} x2="998" y2={y} />
            ))}
          </g>
          <defs>
            <mask id="pm-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="1000" height="420">
              {SEGS.map((d, i) => (
                <path key={i} className={`pm-seg-${i}`} d={d} fill="none" stroke="#fff" strokeWidth="16" />
              ))}
            </mask>
          </defs>
          {SEGS.map((d, i) => (
            <path key={i} className={`pm-track-${i}`} d={d} fill="none" stroke="none" />
          ))}
          <path d={FULL} fill="none" stroke="var(--color-primary)" strokeWidth="4" strokeDasharray="0.5 13" strokeLinecap="round" mask="url(#pm-mask)" />
        </svg>
        <ul aria-label={`A passing move worth ${TOTAL} points`}>
          {NODES.map((n, i) => (
            <li key={i} className="absolute" style={{ left: `${n.x / 10}%`, top: `${(n.y / 420) * 100}%` }}>
              <div className="pm-node -mt-[1.1rem] -ml-[1.1rem] flex flex-col items-center sm:-mt-5 sm:-ml-5">
                <span className="size-[2.2rem] rounded-full border-[3px] border-primary bg-elevated sm:size-10" />
                <span className="mt-1.5 rounded-full bg-elevated px-2 py-0.5 text-[0.6875rem] font-semibold whitespace-nowrap text-fg tabular-nums shadow-[0_1px_2px_rgb(17_22_19/0.08)] sm:text-[0.8125rem]">
                  +{n.pts}
                  <span className="hidden sm:inline"> · {n.label}</span>
                  <span className="sr-only sm:hidden"> {n.label}</span>
                </span>
              </div>
            </li>
          ))}
        </ul>
        {NODES.map((n, i) => (
          <BallStop
            key={i}
            id={`pm-${i}` as `pm-${0 | 1 | 2 | 3 | 4}`}
            still={i === NODES.length - 1}
            className="absolute w-6 -translate-x-1/2 -translate-y-1/2 sm:w-7"
            style={{ left: `${n.x / 10}%`, top: `${(n.y / 420) * 100}%` }}
          />
        ))}
      </div>
    </section>
  );
}
