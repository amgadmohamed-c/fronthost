"use client";

import { ArrowRight, KeyRound } from "lucide-react";
import Link from "next/link";
import { useRef } from "react";
import { buttonStyles } from "@/shared/ui";
import { FINE_POINTER, gsap, magnetize, MOTION, SplitText, useGSAP } from "./gsap";
import { PenaltyGame } from "./penalty-game";

/** Night pitch: mown stripes and a faint touchline (the penalty game draws its own goal in perspective). */
function HeroPitch() {
  return (
    <svg aria-hidden className="absolute inset-0 -z-10 h-full w-full" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
      <g fill="#fff" fillOpacity="0.022">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <rect key={i} x={40 + i * 240} y="40" width="120" height="820" />
        ))}
      </g>
      <rect className="hero-line js-pre" x="40" y="40" width="1360" height="820" rx="4" fill="none" stroke="#fff" strokeOpacity="0.1" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** Chapter 0: the night pitch and a penalty shoot-out (after FramedHero, which owns the site header + h1). Scroll and the same ball leads you through the story. */
export function Hero() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const hero = root.current!;
      const mm = gsap.matchMedia();

      mm.add(MOTION, () => {
        gsap.set(".js-pre", { autoAlpha: 1 });
        const split = SplitText.create(".hero-title", { type: "words", mask: "words" });
        // the hero now follows FramedHero, so its entrance plays when it scrolls in (immediately if already there)
        gsap
          .timeline({ defaults: { ease: "expo.out" }, scrollTrigger: { trigger: hero, start: "top 70%", once: true } })
          .from(".hero-line", { drawSVG: 0, duration: 1.6, ease: "power2.inOut", stagger: 0.06 }, 0)
          .from(split.words, { yPercent: 110, duration: 1.1, stagger: 0.07 }, 0.15)
          .from(".hero-fade", { autoAlpha: 0, y: 18, duration: 0.9, stagger: 0.08 }, 0.55);
      });

      mm.add(FINE_POINTER, () => {
        const unmag = gsap.utils.toArray<HTMLElement>("[data-magnetic]", hero).map((el) => magnetize(el));
        return () => unmag.forEach((u) => u());
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} className="relative isolate min-h-[100svh] overflow-hidden bg-night text-white" aria-labelledby="hero-title">
      <HeroPitch />

      <div className="relative z-10 mx-auto grid max-w-[1280px] grid-cols-1 items-center gap-10 px-4 pt-[clamp(3rem,10vh,7rem)] pb-16 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.95fr)] lg:gap-12">
        <div>
          <p className="hero-fade inline-flex items-center gap-2 text-[0.8125rem] font-medium text-white/70">
            <span className="size-1.5 rounded-full bg-night-accent" />
            Season 3 is live · fantasy football for your crew
          </p>
          <h2
            id="hero-title"
            className="hero-title js-pre mt-5 max-w-[11ch] font-display text-[clamp(3rem,7.4vw,6.25rem)] leading-[0.92] font-bold tracking-[-0.045em] text-balance [&_[class*=mask]]:-mb-[0.26em] [&_[class*=mask]]:pb-[0.26em]"
          >
            Your league. <span className="text-night-accent">Your legends.</span> Your rules.
          </h2>
          <p className="hero-fade mt-7 max-w-[44ch] text-[1.0625rem] text-white/72 sm:text-lg">
            Draft your mates, captain the loudest one and settle it on Sunday. Hoomies turns your five-a-side into a whole season.
          </p>
          <div className="hero-fade mt-9 flex flex-col gap-3 sm:flex-row">
            <Link href="/register" data-magnetic className={buttonStyles({ variant: "inverse", size: "lg", className: "group" })}>
              Enter the league
              <ArrowRight aria-hidden className="size-4 transition-transform duration-(--dur-quick) group-hover:translate-x-1" />
            </Link>
            <Link href="/register?invite=1" data-magnetic className={buttonStyles({ variant: "inverse-outline", size: "lg" })}>
              <KeyRound aria-hidden className="size-4" /> Join with invite code
            </Link>
          </div>
        </div>

        <div className="hero-fade">
          <PenaltyGame />
        </div>
      </div>
    </section>
  );
}
