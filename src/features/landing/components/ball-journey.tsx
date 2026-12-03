"use client";

import { useRef } from "react";
import { cn } from "@/shared/lib/cn";
import { Ball } from "./ball";
import { ball, releaseBall, STOPS, type StopId } from "./ball-store";
import { gsap, MOTION, ScrollTrigger, useGSAP } from "./gsap";

/**
 * Where the ball rests in a section. Its box is the ball (centre + diameter). Renders a static ball for
 * no-JS / reduced motion (`still`, the default); hidden while the journey overlay runs (`data-journey="on"` on the landing root).
 */
export function BallStop({ id, className, style, still = true }: { id: StopId; className?: string; style?: React.CSSProperties; still?: boolean }) {
  return (
    <span aria-hidden data-ball-stop={id} className={cn("pointer-events-none block aspect-square text-night", className)} style={style}>
      {still && <Ball className="group-data-[journey=on]/landing:invisible" />}
    </span>
  );
}

type Leg = { p: () => number; arc?: number; path?: SVGPathElement | null };

// NaN → 0: a ScrollTrigger reports NaN progress while start === end (mid-refresh), which would poison J forever
const clamp01 = (n: number) => (Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0);
const smooth = (t: number) => t * t * (3 - 2 * t);

/**
 * The persistent ball: one fixed layer that travels stop → stop. Journey position J = sum of every leg's
 * scroll progress (0..1 each), smoothed; the ball is drawn between the live rects of stop floor(J) and
 * floor(J)+1, so it follows pins, Flip moves and resizes for free. Mounted last so every section's
 * ScrollTriggers (and pins) already exist.
 */
export function BallJourney() {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add(MOTION, () => {
      const el = root.current!;
      const landing = el.closest<HTMLElement>("[data-landing]")!;
      const stops = STOPS.map((id) => landing.querySelector<HTMLElement>(`[data-ball-stop="${id}"]`)!);
      const q = <T extends Element>(s: string) => landing.querySelector<T>(s);
      const span = (trigger: string, start: string, end: string, endTrigger?: string) => {
        const st = ScrollTrigger.create({ trigger: q(trigger), start, end, endTrigger: endTrigger ? q(endTrigger) : undefined });
        return () => st.progress;
      };
      const byId = (id: string) => ScrollTrigger.getById(id);
      const five = byId("five");
      const pm = byId("pm");
      const pmTime = () => pm?.animation?.time() ?? 0;

      const legs: Leg[] = [
        { p: span("[data-ball-section=kickoff]", "top 75%", "center center"), arc: 0.35 },
        { p: span("[data-ball-section=kickoff]", "center center", "top top", ".five-pin"), arc: 0.25 },
        // hidden inside the pinned card scene: the ball became Bahr's card and reappears at his feet
        { p: () => clamp01(((five?.progress ?? 0) - 0.8) / 0.08), arc: 0 },
        { p: span("[data-ball-section=pm]", "top bottom", "top 85%", ".pm-strip"), arc: 0.3 },
        ...[0, 1, 2, 3].map((i) => ({ p: () => clamp01(pmTime() - (0.3 + i)), path: q<SVGPathElement>(`.pm-track-${i}`) })),
        { p: span("[data-ball-section=race]", "top bottom", "top top", ".race-pin"), arc: 0.3 },
        { p: span(".md-goal", "top bottom", "center 60%"), arc: 0.4 },
      ];

      const rect = (i: number) => {
        const r = stops[i]!.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2, s: r.width };
      };
      const at = (j: number) => {
        const i = Math.min(Math.floor(j), STOPS.length - 1);
        const t = j - i;
        const A = rect(i);
        if (t < 1e-4 || i === STOPS.length - 1) return A;
        const B = rect(i + 1);
        const leg = legs[i]!;
        if (leg.path) {
          const len = leg.path.getTotalLength();
          const m = leg.path.getScreenCTM();
          const e = gsap.parseEase("power1.inOut")(t);
          const pt = leg.path.getPointAtLength(e * len);
          const x = m ? m.a * pt.x + m.c * pt.y + m.e : A.x;
          const y = m ? m.b * pt.x + m.d * pt.y + m.f : A.y;
          return { x, y, s: A.s + (B.s - A.s) * e };
        }
        const e = smooth(t);
        const d = Math.hypot(B.x - A.x, B.y - A.y);
        return {
          x: A.x + (B.x - A.x) * e,
          y: A.y + (B.y - A.y) * e - Math.sin(Math.PI * e) * Math.min(320, d * (leg.arc ?? 0)),
          s: A.s + (B.s - A.s) * e,
        };
      };

      const total = () => legs.reduce((n, l) => n + clamp01(l.p()), 0);
      let target = total();
      let j = target;
      landing.dataset.journey = "on";
      gsap.set(el, { autoAlpha: 1 });

      const tick = () => {
        const next = total();
        if (ball.owner && (Math.abs(next - target) > 1e-4 || Math.abs(window.scrollY - ball.claimY) > 24)) releaseBall();
        target = next;
        const dt = gsap.ticker.deltaRatio(60);
        j += (target - j) * (1 - Math.pow(0.8, dt));
        if (!Number.isFinite(j) || Math.abs(target - j) < 1e-4 || Math.abs(target - j) > 2.5) j = target;
        ball.j = j;
        const p = at(j);
        const scale = (p.s / 100) * ball.os * ball.grow;
        el.style.transform = `translate3d(${(p.x + ball.ox - 50).toFixed(2)}px, ${(p.y + ball.oy - 50).toFixed(2)}px, 0) rotateY(${ball.flip.toFixed(1)}deg) scale(${scale.toFixed(4)}) rotate(${(j * 720 + ball.orot).toFixed(1)}deg)`;
        el.style.opacity = String(ball.fade * ball.go);
      };
      gsap.ticker.add(tick);
      tick();
      return () => {
        gsap.ticker.remove(tick);
        delete landing.dataset.journey;
        ball.j = 0;
      };
    });
  });

  return (
    <div ref={root} aria-hidden className="pointer-events-none invisible fixed top-0 left-0 z-40 size-[100px] text-night will-change-transform">
      <Ball />
    </div>
  );
}
