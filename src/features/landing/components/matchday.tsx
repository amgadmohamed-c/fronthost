"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useRef } from "react";
import { buttonStyles } from "@/shared/ui";
import { ball, claim, restingOn } from "./ball-store";
import { BallStop } from "./ball-journey";
import { PHOTO_CREDITS } from "./celebrations";
import { FINE_POINTER, gsap, magnetize, MOTION, useGSAP } from "./gsap";

const SCORE = [3, 2] as const;
const NET_V = Array.from({ length: 15 }, (_, i) => 60 + i * 20);
const NET_H = [50, 70, 90, 110, 130, 150];
// viewBox 400 x 240: goal frame 40..360 x 30..170, penalty spot at (200, 214)
const SPOT = [200, 214] as const;
const TARGET = [298, 74] as const;

function Reel({ n }: { n: number }) {
  return (
    <span className="inline-block h-[1em] overflow-hidden align-top leading-none">
      <span className="reel block" data-n={n} style={{ transform: `translateY(-${(n / (n + 1)) * 100}%)` }}>
        {Array.from({ length: n + 1 }, (_, i) => (
          <span key={i} className="block h-[1em]">
            {i}
          </span>
        ))}
      </span>
    </span>
  );
}

/** Chapter 4: full-time scoreboard rolls in, then take the shot. The ball hits the net, the net ripples, enter the league. */
export function Matchday() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const el = root.current!;
      const mm = gsap.matchMedia();
      mm.add(MOTION, () => {
        const reels = gsap.utils.toArray<HTMLElement>(".reel", el);
        gsap
          .timeline({ scrollTrigger: { trigger: el.querySelector(".md-board"), start: "top 75%", toggleActions: "play none none reverse" } })
          .fromTo(
            reels,
            { y: 0, yPercent: 0 },
            { yPercent: (i) => -(Number(reels[i]!.dataset.n) / (Number(reels[i]!.dataset.n) + 1)) * 100, duration: 1.4, ease: "power4.inOut", stagger: 0.25 },
          )
          .fromTo(".md-ft", { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.4, ease: "expo.out" }, "-=0.2");

        const goal = el.querySelector<HTMLElement>(".md-goal")!;
        // the journey ball rests on the spot; the shot only offsets it (ball-store), then hands it back
        const shot = gsap
          .timeline({ paused: true, onComplete: () => void (ball.owner = null) })
          .to(ball, {
            ox: () => ((TARGET[0] - SPOT[0]) / 400) * goal.offsetWidth,
            oy: () => ((TARGET[1] - SPOT[1]) / 240) * goal.offsetHeight,
            os: 0.55,
            orot: 720,
            duration: 0.42,
            ease: "power2.in",
          })
          .to(".net-mesh", { scaleY: 0.93, scaleX: 1.03, duration: 0.1, ease: "power2.out", svgOrigin: "200 30" })
          .to(".net-mesh", { scaleY: 1, scaleX: 1, duration: 0.9, ease: "elastic.out(1, 0.3)", svgOrigin: "200 30" })
          .to(".net-v", { keyframes: { x: [0, 5, -4, 2, 0] }, duration: 0.8, stagger: { each: 0.025, from: 12 }, ease: "none" }, "<-0.05")
          .fromTo(".md-goal-word", { scale: 0.4, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.5, ease: "back.out(3)" }, "<")
          .to(ball, { go: 0, duration: 0.25 }, "+=0.35")
          .set(ball, { ox: 0, oy: 0, os: 1, orot: 0 })
          .to(ball, { go: 1, duration: 0.3 })
          .to(".md-goal-word", { autoAlpha: 0, duration: 0.3 }, "<");
        const release = () => {
          shot.pause();
          gsap.to(".md-goal-word", { autoAlpha: 0, duration: 0.2 });
          gsap.to(ball, { ox: 0, oy: 0, os: 1, orot: 0, go: 1, duration: 0.35, ease: "power2.out", overwrite: "auto" });
        };
        const take = () => {
          if (shot.isActive() || !restingOn("matchday")) return;
          claim(release);
          shot.invalidate().restart();
        };
        const cta = el.querySelector<HTMLElement>(".md-cta")!;
        cta.addEventListener("pointerenter", take);
        cta.addEventListener("focus", take);
        goal.addEventListener("click", take);
        return () => {
          cta.removeEventListener("pointerenter", take);
          cta.removeEventListener("focus", take);
          goal.removeEventListener("click", take);
        };
      });
      mm.add(FINE_POINTER, () => {
        const off = magnetize(el.querySelector<HTMLElement>(".md-cta")!, 0.35);
        return off;
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} aria-labelledby="md-title" className="mx-auto max-w-[1280px] px-4 py-24 sm:px-8 lg:py-32">
      <p className="text-[0.8125rem] font-semibold tracking-[0.1em] text-primary uppercase">Chapter 4</p>
      <h2 id="md-title" className="mt-3 text-[clamp(2.5rem,6vw,4.5rem)] leading-[0.95] font-bold tracking-[-0.04em]">Matchday.</h2>
      <p className="mt-5 max-w-[46ch] text-lg text-muted">Deadlines, fixtures and meetups in one place. Then it&apos;s ninety minutes of shouting at your phone.</p>

      <div className="mt-12 grid grid-cols-1 items-center gap-10 overflow-hidden rounded-[28px] bg-night p-6 text-white sm:p-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16 lg:p-14">
        <div className="md-board">
          <p className="text-[0.75rem] font-semibold tracking-[0.12em] text-white/60 uppercase">Gameweek 5 · Zamalek Club, Pitch 3</p>
          <div className="mt-5 flex items-center gap-4 font-display sm:gap-6" aria-label={`Hoomies FC ${SCORE[0]}, Night Owls ${SCORE[1]}`} role="img">
            <span className="text-2xl font-bold text-white/80 sm:text-3xl">HMS</span>
            <span className="flex items-center gap-2 text-[clamp(4.5rem,11vw,8rem)] leading-none font-bold tracking-[-0.04em] tabular-nums">
              <span className="rounded-2xl bg-white/[0.06] px-3 py-2"><Reel n={SCORE[0]} /></span>
              <span className="text-white/30">–</span>
              <span className="rounded-2xl bg-white/[0.06] px-3 py-2"><Reel n={SCORE[1]} /></span>
            </span>
            <span className="text-2xl font-bold text-white/80 sm:text-3xl">NOX</span>
          </div>
          <p className="md-ft mt-5 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-sm font-semibold">
            <span className="size-1.5 rounded-full bg-night-accent" /> Full time
          </p>
          <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link href="/register" className={buttonStyles({ variant: "inverse", size: "lg", className: "md-cta group" })}>
              Enter the league
              <ArrowRight aria-hidden className="size-4 transition-transform duration-(--dur-quick) group-hover:translate-x-1" />
            </Link>
            <Link href="/login" className="text-sm font-semibold text-white/70 underline-offset-4 hover:text-white hover:underline sm:ml-3">
              I already play. Log in
            </Link>
          </div>
        </div>

        <button type="button" className="md-goal relative block w-full cursor-pointer rounded-2xl" style={{ aspectRatio: "400 / 240" }} aria-label="Take a shot at goal">
          <svg aria-hidden viewBox="0 0 400 240" className="absolute inset-0 h-full w-full overflow-visible">
            <line x1="0" y1="170" x2="400" y2="170" stroke="#fff" strokeOpacity="0.18" strokeWidth="2" />
            <path d="M120 170 V196 H280 V170" fill="none" stroke="#fff" strokeOpacity="0.18" strokeWidth="2" />
            <circle cx={SPOT[0]} cy={SPOT[1]} r="3" fill="#fff" fillOpacity="0.4" />
            <g className="net-mesh" stroke="#fff" strokeOpacity="0.22" strokeWidth="1.25">
              {NET_V.map((x) => (
                <line key={x} className="net-v" x1={x} y1="34" x2={x} y2="168" />
              ))}
              {NET_H.map((y) => (
                <line key={y} x1="44" y1={y} x2="356" y2={y} />
              ))}
            </g>
            <path d="M40 170 V30 H360 V170" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="md-goal-word invisible absolute top-[18%] left-1/2 -translate-x-1/2 font-display text-[clamp(2rem,5vw,3.5rem)] font-bold tracking-[-0.04em] text-night-accent">
            GOAL!
          </span>
          <BallStop
            id="matchday"
            className="absolute w-[10%] -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${(SPOT[0] / 400) * 100}%`, top: `${(SPOT[1] / 240) * 100}%` }}
          />
        </button>
      </div>

      <footer className="mt-14 flex flex-col gap-2 text-[0.8125rem] text-muted sm:flex-row sm:justify-between">
        <p>© 2026 Hoomies Fantasy</p>
        <p>Not affiliated with any professional league or club.</p>
      </footer>
      <p className="mt-3 text-xs text-muted">Photos: {PHOTO_CREDITS.join(" · ")}.</p>
    </section>
  );
}
