"use client";

import { useRef } from "react";
import { Pitch, PITCH } from "@/shared/pitch";
import { PlayerCard } from "@/shared/ui";
import { ball } from "./ball-store";
import { BallStop } from "./ball-journey";
import { gsap, MOTION, useGSAP } from "./gsap";

/**
 * Static showcase copy of the mock league's eyad team (landing never imports feature fixtures).
 * slot = card centre in pitch units (50 x 70, attacking up), 1-2-1.
 */
const FIVE = [
  { name: "Omar", position: "GK", rating: 6.8, price: 6.8, pointsPerGame: 10.0, slot: [25, 61], fan: -1 },
  { name: "Belal", position: "DEF", rating: 4.3, price: 6.02, pointsPerGame: 6.17, slot: [25, 44], fan: -2 },
  { name: "3wad", position: "MID", rating: 6.1, price: 9.15, pointsPerGame: 6.2, slot: [37, 27], fan: 2 },
  { name: "Bahr", position: "MID", rating: 9.6, price: 14.4, pointsPerGame: 9.71, slot: [13, 27], fan: 0, captain: true },
  { name: "Mando", position: "ATT", rating: 8.8, price: 12.32, pointsPerGame: 9.86, slot: [25, 10], fan: 1 },
] as const;
const CAPTAIN = 3;
const BUDGET = FIVE.reduce((n, p) => n + p.price, 0);
const { w: W, h: H } = PITCH;
/** card layout width = 36% of the stage (the big centre card); on the pitch it rests at 22% */
const BIG = 0.36;
const SLOT_SCALE = 0.22 / BIG;
const BALL = 0.12; // ball diameter on the centre spot, share of stage width

/**
 * Chapter 1 (pinned, scrubbed): the ball lands on the centre spot, flips into Bahr's card, four cards fan
 * out from behind it, then all five spread onto the pitch as a 1-2-1. The ball pops back out at Bahr's feet.
 */
export function BuildFive() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION, () => {
        const stage = root.current!.querySelector<HTMLElement>(".five-stage")!;
        const cards = gsap.utils.toArray<HTMLElement>(".five-card", stage);
        const sw = () => stage.offsetWidth;
        const toCentreX = (i: number) => () => ((W / 2 - FIVE[i]!.slot[0]) / W) * sw();
        const toCentreY = (i: number) => () => ((H / 2 - FIVE[i]!.slot[1]) / H) * stage.offsetHeight;
        const fanX = (i: number) => () => toCentreX(i)() + FIVE[i]!.fan * (sw() > 400 ? 0.2 : 0.17) * sw();
        const fanY = (i: number) => () => toCentreY(i)() + Math.abs(FIVE[i]!.fan) * 0.025 * sw();
        const others = cards.filter((_, i) => i !== CAPTAIN);
        const oi = FIVE.map((_, i) => i).filter((i) => i !== CAPTAIN);
        const captain = cards[CAPTAIN]!;

        const tl = gsap.timeline({
          defaults: { ease: "power2.inOut" },
          scrollTrigger: { id: "five", trigger: root.current!.querySelector(".five-pin"), start: "top top", end: "+=260%", pin: true, scrub: 0.6, invalidateOnRefresh: true },
        });
        tl.set(captain, { zIndex: 6 }, 0)
          // ball charges up and flips edge-on…
          .fromTo(ball, { grow: 1, flip: 0 }, { grow: 1.25, flip: 90, duration: 0.6, ease: "power2.in" }, 0)
          .set(ball, { fade: 0 }, 0.6)
          // …and the card flips in from the same spot and size
          .fromTo(
            captain,
            { x: toCentreX(CAPTAIN), y: toCentreY(CAPTAIN), scale: (BALL * 1.25) / BIG, rotationY: -90, autoAlpha: 0 },
            { scale: 1, rotationY: 0, duration: 0.9, ease: "power3.out" },
            0.6,
          )
          .set(captain, { autoAlpha: 1 }, 0.6)
          .fromTo(".five-pitch", { autoAlpha: 0.35 }, { autoAlpha: 1, duration: 2.6 }, 1.4);
        others.forEach((c, k) => {
          const i = oi[k]!;
          tl.fromTo(
            c,
            { x: toCentreX(i), y: toCentreY(i), scale: 0.6, rotation: 0, autoAlpha: 0 },
            { x: fanX(i), y: fanY(i), scale: 0.85, rotation: FIVE[i]!.fan * 8, autoAlpha: 1, duration: 1.1, ease: "power3.out", immediateRender: true },
            1.6 + Math.abs(FIVE[i]!.fan) * 0.15,
          );
        });
        tl.to(cards, { x: 0, y: 0, rotation: 0, scale: SLOT_SCALE, duration: 2.1, stagger: { each: 0.12, from: "center" } }, 3.4)
          .fromTo(".five-stat", { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.5, stagger: 0.2, ease: "power2.out" }, 5.4)
          // ball (hidden) walks to Bahr's feet while the journey leg runs (five progress 0.8 → 0.88), then pops out
          .set(ball, { flip: 0, grow: 0.4 }, 8.8)
          .to(ball, { fade: 1, grow: 1, duration: 0.5, ease: "back.out(3)" }, 8.9)
          .to({}, { duration: 0.6 });
      });
    },
    { scope: root },
  );

  const stat = "five-stat";
  return (
    <section ref={root} aria-labelledby="five-title" className="relative">
      <div className="five-pin mx-auto grid min-h-[100svh] max-w-[1280px] grid-cols-1 content-center items-center gap-5 px-4 py-6 sm:px-8 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:gap-14 lg:py-10">
        <div>
          <p className="text-[0.8125rem] font-semibold tracking-[0.1em] text-primary uppercase">Chapter 1</p>
          <h2 id="five-title" className="mt-2 text-[clamp(2.25rem,5vw,4.5rem)] leading-[0.95] font-bold tracking-[-0.04em] text-balance sm:mt-3">
            Build your five.
          </h2>
          <p className="mt-3 max-w-[40ch] text-base text-pretty text-muted sm:mt-5 sm:text-lg">
            Five starters, one sub, one budget. Your captain&apos;s points count double.
          </p>
        </div>

        <div
          className="five-stage relative mx-auto w-full max-w-[min(343px,calc((100svh-18rem)*50/70))] lg:w-[min(460px,calc((100svh-6rem)*50/70))] lg:max-w-none"
          style={{ aspectRatio: `${W} / ${H}`, perspective: "1100px" }}
          role="group"
          aria-label="Your five in a 1-2-1: Omar in goal, Belal in defence, 3wad and Bahr in midfield with Bahr as captain, Mando up front"
        >
          <div className="five-pitch absolute inset-0 overflow-hidden rounded-panel border border-pitch-line">
            <Pitch draw={false} />
          </div>
          <BallStop id="five" still={false} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: "50%", top: "50%", width: `${BALL * 100}%` }} />
          {FIVE.map((p, i) => (
            <PlayerCard
              key={p.name}
              name={p.name}
              position={p.position}
              rating={p.rating}
              price={p.price}
              pointsPerGame={p.pointsPerGame}
              captain={"captain" in p && p.captain}
              className="five-card absolute! shadow-[0_1px_2px_rgb(17_22_19/0.06),0_8px_24px_-12px_rgb(17_22_19/0.25)] [backface-visibility:hidden]"
              // centred with margins (% of stage width), not CSS translate, so GSAP owns the whole transform
              style={{ left: `${(p.slot[0] / W) * 100}%`, top: `${(p.slot[1] / H) * 100}%`, width: `${BIG * 100}%`, marginLeft: `${-BIG * 50}%`, marginTop: `${-BIG * 70}%`, transform: `scale(${SLOT_SCALE})`, zIndex: i === CAPTAIN ? 6 : 5 - Math.abs(p.fan) }}
            />
          ))}
          <BallStop id="five-captain" className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${(19.5 / W) * 100}%`, top: `${(36 / H) * 100}%`, width: "5.5%" }} />
        </div>

        <dl className="grid grid-cols-3 gap-3 lg:grid-cols-1 lg:gap-7">
          <div className={stat}>
            <dt className="text-[0.6875rem] font-medium tracking-[0.06em] text-muted uppercase sm:text-[0.75rem]">Formation</dt>
            <dd className="mt-1 font-display text-xl font-bold tabular-nums sm:text-3xl">1-2-1</dd>
          </div>
          <div className={stat}>
            <dt className="text-[0.6875rem] font-medium tracking-[0.06em] text-muted uppercase sm:text-[0.75rem]">Budget</dt>
            <dd className="mt-1 font-display text-xl font-bold whitespace-nowrap tabular-nums sm:text-3xl">
              {BUDGET.toFixed(2)}
              <span className="text-xs text-subtle sm:text-lg"> / 55.00</span>
            </dd>
          </div>
          <div className={stat}>
            <dt className="text-[0.6875rem] font-medium tracking-[0.06em] text-muted uppercase sm:text-[0.75rem]">Captain</dt>
            <dd className="mt-1 font-display text-xl font-bold sm:text-3xl">
              Bahr <span className="text-primary">×2</span>
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
