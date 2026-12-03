"use client";

import { Trophy } from "lucide-react";
import { useRef } from "react";
import { cn } from "@/shared/lib/cn";
import { BallStop } from "./ball-journey";
import { Flip, gsap, MOTION, ScrollTrigger, useGSAP } from "./gsap";

/** Totals after GW1..GW5. Rendered in final order; the motion replays the season from GW1. */
const TEAMS = [
  { team: "Eyad's Hoomies", mgr: "Eyad (you)", initials: "EY", you: true, pts: [41, 72, 97, 117, 139] },
  { team: "Bahr Rush", mgr: "Bahr", initials: "BA", pts: [58, 79, 95, 118, 131] },
  { team: "Mando Magic", mgr: "Mando", initials: "MA", pts: [62, 81, 99, 113, 124] },
  { team: "Omar's Wall", mgr: "Omar", initials: "OM", pts: [55, 77, 96, 108, 117] },
  { team: "Farghal FC", mgr: "Farghal", initials: "FA", pts: [49, 70, 90, 104, 110] },
];
const STEPS = 5;
const orderAt = (step: number) => TEAMS.map((t, i) => ({ i, p: t.pts[step]! })).sort((a, b) => b.p - a.p).map((r) => r.i);

/** Chapter 3 (pinned): rows race and reorder with Flip as the season plays; the ball rides your row up to #1. */
export function TableRace() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION, () => {
        const el = root.current!;
        const rows = gsap.utils.toArray<HTMLElement>(".race-row", el);
        const pts = rows.map((r) => r.querySelector<HTMLElement>(".race-pts")!);
        const gw = el.querySelector<HTMLElement>(".race-gw")!;
        const crown = el.querySelector<HTMLElement>(".race-crown")!;
        let current = -1;

        const apply = (step: number, animate: boolean) => {
          if (step === current) return;
          current = step;
          const state = animate ? Flip.getState(rows) : null;
          orderAt(step).forEach((teamIdx, rank) => (rows[teamIdx]!.style.order = String(rank)));
          rows.forEach((_, i) => (pts[i]!.textContent = String(TEAMS[i]!.pts[step])));
          gw.textContent = String(step + 1);
          const top = orderAt(step)[0] === 0;
          gsap.to(crown, { autoAlpha: top ? 1 : 0, scale: top ? 1 : 0.5, duration: 0.4, ease: top ? "back.out(3)" : "power2.in" });
          if (state) Flip.from(state, { duration: 0.75, ease: "power3.inOut", stagger: 0.02 });
        };
        apply(0, false);

        ScrollTrigger.create({
          trigger: el.querySelector(".race-pin"),
          start: "top top",
          end: "+=170%",
          pin: true,
          onUpdate: (self) => apply(Math.min(STEPS - 1, Math.floor(self.progress * STEPS * 0.999)), true),
        });
        return () => {
          rows.forEach((r, i) => {
            r.style.order = "";
            pts[i]!.textContent = String(TEAMS[i]!.pts[STEPS - 1]);
          });
          gw.textContent = String(STEPS);
        };
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} data-ball-section="race" aria-labelledby="race-title" className="border-y border-line bg-elevated">
      <div className="race-pin mx-auto grid min-h-[100svh] max-w-[1280px] grid-cols-1 items-center gap-10 px-4 py-16 sm:px-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16">
        <div>
          <p className="text-[0.8125rem] font-semibold tracking-[0.1em] text-primary uppercase">Chapter 3</p>
          <h2 id="race-title" className="mt-3 text-[clamp(2.5rem,6vw,4.5rem)] leading-[0.95] font-bold tracking-[-0.04em]">The table never lies.</h2>
          <p className="mt-5 max-w-[42ch] text-lg text-muted">
            A live table, manager of the week and rank swings that keep the group chat loud until Sunday night.
          </p>
          <p className="mt-8 font-display text-sm font-semibold text-muted tabular-nums">
            After gameweek <span className="race-gw text-fg">{STEPS}</span>
          </p>
        </div>

        <div className="relative">
          <ol aria-hidden className="absolute top-0 left-0 flex flex-col">
            {TEAMS.map((_, i) => (
              <li key={i} className="flex h-[4.25rem] w-10 items-center font-display text-lg font-bold text-subtle tabular-nums sm:h-[4.75rem]">
                {i + 1}
              </li>
            ))}
          </ol>
          <ol className="ml-10 flex flex-col" aria-label="League table after gameweek 5">
            {TEAMS.map((t) => (
              <li
                key={t.team}
                className={cn(
                  "race-row relative flex h-[4.25rem] items-center gap-3 rounded-[14px] px-3 sm:h-[4.75rem] sm:px-4",
                  t.you ? "z-10 bg-accent-soft" : "border-b border-line",
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    "flex size-9 shrink-0 items-center justify-center rounded-full text-[0.6875rem] font-bold",
                    t.you ? "bg-primary text-primary-ink" : "bg-surface-hover text-fg",
                  )}
                >
                  {t.initials}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="truncate font-semibold">{t.team}</span>
                    {t.you && <Trophy aria-hidden className="race-crown size-4 shrink-0 text-primary" />}
                  </span>
                  <span className="block truncate text-[0.8125rem] text-muted">{t.mgr}</span>
                </span>
                {t.you && <BallStop id="race" className="w-5 shrink-0 sm:w-6" />}
                <span className="font-display text-xl font-bold tabular-nums">
                  <span className="race-pts">{t.pts[STEPS - 1]}</span>
                  <span className="sr-only"> points</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
