"use client";

import { useRef } from "react";
import { BallStop } from "./ball-journey";
import { gsap, MOTION, useGSAP } from "./gsap";

/** Chapter transition: night fades to paper while the ball arcs out of the hero onto the centre spot. */
export function Kickoff() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION, () => {
        const trigger = root.current;
        gsap.fromTo(".ko-night", { autoAlpha: 1 }, { autoAlpha: 0, ease: "none", scrollTrigger: { trigger, start: "top 55%", end: "center 35%", scrub: true } });
        gsap.fromTo(".ko-copy-night", { autoAlpha: 1 }, { autoAlpha: 0, ease: "none", scrollTrigger: { trigger, start: "top 40%", end: "center 45%", scrub: true } });
        gsap.fromTo(".ko-copy-paper", { autoAlpha: 0 }, { autoAlpha: 1, ease: "none", scrollTrigger: { trigger, start: "top 30%", end: "center 40%", scrub: true } });
        gsap.fromTo(".ko-circle", { scale: 0.6, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, ease: "power2.out", scrollTrigger: { trigger, start: "top 60%", end: "center center", scrub: 0.6 } });
      });
    },
    { scope: root },
  );

  const title = "font-display text-[clamp(3.5rem,12vw,10rem)] leading-none font-bold tracking-[-0.05em]";
  return (
    <section ref={root} data-ball-section="kickoff" aria-labelledby="ko-title" className="relative isolate h-[100svh] min-h-[600px] overflow-hidden">
      <div aria-hidden className="ko-night absolute inset-0 -z-10 bg-night opacity-0" />
      <div aria-hidden className="absolute inset-x-0 top-1/2 h-px bg-line-strong" />
      <div aria-hidden className="ko-circle absolute top-1/2 left-1/2 -mt-[clamp(100px,14vw,150px)] -ml-[clamp(100px,14vw,150px)] size-[clamp(200px,28vw,300px)] rounded-full border border-line-strong" />
      <BallStop id="kickoff" className="absolute top-1/2 left-1/2 -mt-[clamp(24px,2.5vw,32px)] -ml-[clamp(24px,2.5vw,32px)] w-[clamp(48px,5vw,64px)]" />

      <div className="absolute inset-x-0 top-[13%] grid px-4 text-center">
        <p aria-hidden className={`ko-copy-night invisible col-start-1 row-start-1 text-white ${title}`}>
          Kick-off.
        </p>
        <h2 id="ko-title" className={`ko-copy-paper col-start-1 row-start-1 ${title}`}>
          Kick-off.
        </h2>
      </div>
      <p className="ko-copy-paper absolute inset-x-0 bottom-[14%] mx-auto max-w-[34ch] px-4 text-center text-lg text-pretty text-muted">
        One season, four chapters. Scroll and the ball shows you around.
      </p>
    </section>
  );
}
