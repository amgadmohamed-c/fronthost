"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useRef } from "react";
import { cn } from "@/shared/lib/cn";
import { buttonStyles, HoomiesCrest } from "@/shared/ui";
import { CelebrationImage } from "./celebration-art";
import { caption, CELEBRATIONS, HERO_SHOT, plateNo } from "./celebrations";
import { gsap, MOTION, useGSAP } from "./gsap";
import { whenIntroDone } from "./intro";
import { Cup, Medal, Shield } from "./trophies";

/** The scene runs only where its CSS layout (`scene:` variant) applies: JS + full motion. */
const SCENE = `${MOTION} and (scripting: enabled)`;

type Wall =
  | { kind: "photo"; shot: number; x: number; y: number; w: number; h: number; sp: number; rot: number }
  | { kind: "cup" | "medal" | "shield" | "text"; x: number; y: number; w: number; sp: number; rot: number };

/**
 * The trophy wall, in the approved comp's 1440x900 design px: `y` is where an item hangs before the wall
 * scrolls, `sp` its parallax speed. Desktop scales it as one artboard (--u); below lg it is a single
 * column (alternating sides by x) with gentler parallax; reduced motion gets a static salon hang.
 */
const WALL: readonly Wall[] = [
  { kind: "photo", shot: 0, x: 96, y: 780, w: 320, h: 214, sp: 1.15, rot: -2 },
  { kind: "cup", x: 1120, y: 820, w: 170, sp: 0.9, rot: 0 },
  { kind: "medal", x: 560, y: 1120, w: 120, sp: 1.3, rot: -6 },
  { kind: "photo", shot: 3, x: 1010, y: 1150, w: 250, h: 330, sp: 1.05, rot: 2 },
  { kind: "photo", shot: 5, x: 150, y: 1330, w: 380, h: 254, sp: 0.95, rot: 1.5 },
  { kind: "photo", shot: 1, x: 640, y: 1450, w: 280, h: 187, sp: 1.12, rot: -1.5 },
  { kind: "shield", x: 1160, y: 1560, w: 140, sp: 1.2, rot: 4 },
  { kind: "text", x: 220, y: 1700, w: 1000, sp: 1, rot: 0 },
  { kind: "medal", x: 230, y: 1880, w: 110, sp: 1.05, rot: 5 },
  { kind: "photo", shot: 4, x: 980, y: 1900, w: 320, h: 214, sp: 1, rot: -2 },
  { kind: "photo", shot: 2, x: 440, y: 2060, w: 300, h: 200, sp: 1, rot: 1 },
];
/** comp px the wall travels at 1440x900 */
const WALL_RUN = 1500;
const TROPHY = { cup: Cup, medal: Medal, shield: Shield } as const;

function SiteHeader() {
  return (
    <header className="fh-chrome js-pre absolute inset-x-0 top-0 z-30">
      <div className="mx-auto flex h-18 max-w-[1376px] items-center justify-between px-4 sm:px-8">
        <Link href="/" className="flex items-center gap-2.5" aria-label="Hoomies Fantasy home">
          <HoomiesCrest className="size-9" />
          <span className="font-display text-lg font-bold tracking-[-0.02em]">Hoomies</span>
        </Link>
        <nav className="flex items-center gap-1 sm:gap-2" aria-label="Account">
          <Link href="/login" className={buttonStyles({ variant: "inverse-outline", size: "sm", className: "border-transparent" })}>
            Log in
          </Link>
          <Link href="/register" className={buttonStyles({ variant: "inverse", size: "sm" })}>
            Get started
          </Link>
        </nav>
      </div>
    </header>
  );
}

function WallPiece({ it }: { it: Wall }) {
  const left = it.x < 720;
  const style = { "--x": it.x, "--y": it.y, "--w": it.w, rotate: `${it.rot}deg` } as React.CSSProperties;
  const place = "fh-item shrink-0 scene:lg:absolute scene:lg:top-[calc(var(--y)*var(--u))] scene:lg:left-[calc(var(--x)*var(--u))] scene:lg:w-[calc(var(--w)*var(--u))]";

  if (it.kind === "text") {
    return (
      <div data-speed={it.sp} style={style} className={cn(place, "order-first basis-full pb-4 text-center scene:order-none scene:basis-auto scene:py-10 scene:lg:py-0")}>
        <p className="font-mono text-[10px] tracking-[0.22em] text-chalk/60 sm:text-[11px]">THE TROPHY WALL · SEASON 3</p>
        <h2 className="mt-3.5 font-display text-[clamp(2.75rem,10vw,5.75rem)] leading-[0.95] font-bold tracking-[-0.045em] scene:lg:text-[calc(92*var(--u))]">
          Every goal, <span className="font-serif font-normal tracking-[-0.02em] text-night-accent italic">kept.</span>
        </h2>
      </div>
    );
  }
  if (it.kind === "photo") {
    const shot = CELEBRATIONS[it.shot]!;
    return (
      <figure
        data-speed={it.sp}
        style={style}
        className={cn(
          place,
          "w-[min(100%,calc(var(--w)*0.85px))] scene:w-[min(78%,calc(var(--w)*1px))]",
          left ? "scene:self-start" : "scene:self-end",
        )}
      >
        <div className="bg-mat p-2.5 shadow-print-sm sm:p-3">
          <div role="img" aria-label={caption(shot)} className="relative overflow-hidden bg-print" style={{ aspectRatio: `${it.w} / ${it.h}` }}>
            <CelebrationImage shot={shot} sizes="(min-width: 1024px) 30vw, 80vw" />
          </div>
        </div>
        <figcaption className="mt-2.5 font-mono text-[10px] tracking-[0.16em] text-chalk/60">
          PLATE {plateNo(it.shot)} · {shot.who.toUpperCase()}
        </figcaption>
      </figure>
    );
  }
  const Trophy = TROPHY[it.kind];
  return (
    <div
      aria-hidden
      data-speed={it.sp}
      style={style}
      className={cn(place, "w-[calc(var(--w)*0.6px)] scene:w-[calc(var(--w)*0.55px)]", left ? "scene:self-start scene:ml-[8%]" : "scene:self-end scene:mr-[8%]", "scene:lg:m-0")}
    >
      <Trophy className="block h-auto w-full drop-shadow-[0_18px_30px_var(--color-night-deep)]" />
    </div>
  );
}

/**
 * Chapter -1: the season, framed. A ~400vh section with a sticky stage and one scrubbed timeline.
 * 0-35%: the full-bleed hero plate (handed over by the Preloader) zooms out into a print on a paper mat,
 * the flanking words + CTAs slide in. Then the stage lifts away while the trophy wall scrolls past at
 * per-item parallax. The sticky end lets the penalty-game Hero follow in normal flow.
 * Static markup = the framed end state + the wall as a static hang (reduced motion / no JS).
 */
export function FramedHero() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const el = root.current!;
      const q = (s: string) => el.querySelector<HTMLElement>(s)!;
      const frame = q(".fh-frame");
      const slot = q(".fh-slot");
      const wall = q(".fh-wall");
      const items = gsap.utils.toArray<HTMLElement>(".fh-item", el);
      const mm = gsap.matchMedia();

      mm.add({ lg: `${SCENE} and (min-width: 64rem)`, base: `${SCENE} and (max-width: 63.98rem)` }, (ctx) => {
        const lg = Boolean(ctx.conditions?.lg);

        // header + full-bleed copy arrive once the preloader has handed over (or right away)
        gsap.set(".js-pre", { autoAlpha: 1 });
        const reveal = gsap
          .timeline({ paused: true, defaults: { ease: "expo.out" } })
          .from(".fh-chrome", { autoAlpha: 0, y: -12, duration: 0.8 }, 0)
          .from(".fh-in", { autoAlpha: 0, y: 28, duration: 1.1, stagger: 0.08 }, 0.05);
        const unsubscribe = whenIntroDone(() => reveal.play());

        // the slot is where CSS puts the framed print; the plate/mat tween from the stage to it
        const box = () => {
          let l = 0;
          let t = 0;
          for (let n: HTMLElement | null = slot; n && n !== frame; n = n.offsetParent as HTMLElement | null) {
            l += n.offsetLeft;
            t += n.offsetTop;
          }
          const pad = parseFloat(getComputedStyle(slot).paddingLeft) || 0;
          return { l, t, w: slot.offsetWidth, h: slot.offsetHeight, pad };
        };
        const full = { left: 0, top: 0, width: () => frame.clientWidth, height: () => frame.clientHeight };
        const vh = () => frame.clientHeight;
        // zoom takes ~1.06 viewports of scroll; the rest of the sticky run is the wall
        const Z = lg ? 0.353 : 0.265;
        const W0 = Z + 0.023;
        const WALL_D = 1 - W0;
        const side = Z * 0.72;

        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: { id: "framed", trigger: el, start: "top top", end: "bottom bottom", scrub: 0.6, invalidateOnRefresh: true },
        });
        tl.fromTo(
          ".fh-plate",
          full,
          {
            left: () => box().l + box().pad,
            top: () => box().t + box().pad,
            width: () => box().w - 2 * box().pad,
            height: () => box().h - 2 * box().pad,
            ease: "power2.out",
            duration: Z,
          },
          0,
        )
          .fromTo(".fh-mat", full, { left: () => box().l, top: () => box().t, width: () => box().w, height: () => box().h, ease: "power2.out", duration: Z }, 0)
          .fromTo(".fh-mat", { opacity: 0 }, { opacity: 1, duration: Z * 0.28, ease: "power1.out" }, 0)
          .fromTo(".fh-inner", { scale: 1.18 }, { scale: 1, ease: "power2.out", duration: Z }, 0)
          .to(".fh-copy, .fh-cue", { autoAlpha: 0, y: -20, duration: Z * 0.13 }, 0)
          .to(".fh-scrim", { autoAlpha: 0, duration: Z * 0.2 }, 0)
          .fromTo(".fh-side", { autoAlpha: 0 }, { autoAlpha: 1, duration: side, ease: "power1.out" }, Z * 0.28)
          .fromTo(".fh-left", lg ? { x: -40 } : { y: 24 }, { x: 0, y: 0, duration: side, ease: "power1.out" }, Z * 0.28)
          .fromTo(".fh-right", lg ? { x: 40 } : { y: 24 }, { x: 0, y: 0, duration: side, ease: "power1.out" }, Z * 0.28)
          .fromTo(".fh-rail", { scaleY: 0 }, { scaleY: 1, duration: 1 }, 0);

        if (lg) {
          const u = () => wall.offsetWidth / 1440;
          const run = () => WALL_RUN * u() + (vh() - 900 * u());
          tl.to(frame, { y: () => -run(), duration: WALL_D }, W0);
          items.forEach((it) => tl.to(it, { y: () => -run() * Number(it.dataset.speed), duration: WALL_D }, W0));
        } else {
          // phones: frame and wall travel as one column (the frame fills the screen, so they must not overlap)
          const lift = () => -(wall.offsetHeight + vh() * 0.08);
          tl.to(frame, { y: lift, duration: WALL_D }, W0);
          tl.to(wall, { y: lift, duration: WALL_D }, W0);
          items.forEach((it) => tl.to(it, { y: () => -(Number(it.dataset.speed) - 1) * 320, duration: WALL_D }, W0));
        }
        return unsubscribe;
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} aria-labelledby="fh-title" className="fh-vars relative isolate bg-night-deep text-chalk scene:h-[500svh] scene:lg:h-[400svh]">
      <h1 id="fh-title" className="sr-only">
        The season, framed. Hoomies fantasy football for your crew.
      </h1>
      <div className="relative scene:sticky scene:top-0 scene:h-svh scene:overflow-clip">
        <SiteHeader />
        {/* keeps the transparent header legible while prints scroll under it (fades in with the framed state) */}
        <div aria-hidden className="fh-side pointer-events-none absolute inset-x-0 top-0 z-20 hidden h-24 bg-linear-to-b from-night-deep to-transparent scene:block scene:opacity-0" />

        {/* scroll rail (desktop): how far through the story you are. Labels dropped: they collided with the CTA column. */}
        <div aria-hidden className="fh-chrome js-pre pointer-events-none absolute top-1/2 right-6 z-30 hidden h-[300px] w-0.5 -translate-y-1/2 bg-chalk/15 scene:lg:block">
          <span className="fh-rail absolute inset-0 origin-top bg-night-accent" style={{ transform: "scaleY(0)" }} />
        </div>

        <div className="fh-frame relative z-10 flex min-h-svh flex-col justify-center px-6 pt-18 pb-8 sm:pt-22 sm:pb-12 scene:absolute scene:inset-0 scene:min-h-0 lg:px-16 lg:pb-[calc(12px+3svh)]">
          <div className="mx-auto grid w-full max-w-[1312px] grid-cols-1 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:gap-x-12">
            {/* the print: eyebrow, mat + plate, caption */}
            <div className="flex flex-col items-center lg:col-start-2 lg:row-start-1">
              <p className="fh-side mb-[26px] font-mono [@media(max-height:640px)]:hidden text-[10px] tracking-[0.2em] text-chalk/60 scene:opacity-0 lg:text-[11px]">
                PLATE {plateNo(CELEBRATIONS.length - 1)} · SEASON 3<span className="max-sm:hidden"> · THE HOOMIES</span>
              </p>
              <div className="fh-slot relative scene:static">
                <div className="fh-mat absolute inset-0 bg-mat shadow-print scene:opacity-0" />
                <div role="img" aria-label={caption(HERO_SHOT)} className="fh-plate absolute inset-(--pad) z-[1] overflow-hidden bg-print scene:inset-0">
                  <div className="fh-inner absolute inset-0 origin-[50%_42%] scene:[transform:scale(1.18)]">
                    <CelebrationImage shot={HERO_SHOT} sizes="100vw" preload />
                  </div>
                  <div className="fh-scrim absolute inset-x-0 bottom-0 hidden h-1/2 bg-linear-to-t from-night-deep/70 to-transparent scene:block" />
                  <div className="film-grain absolute inset-0" />
                </div>
              </div>
              <p className="fh-side mt-[18px] text-center font-serif [@media(max-height:640px)]:mt-3 [@media(max-height:640px)]:text-base text-lg text-chalk/80 italic scene:opacity-0 lg:text-[22px]">{caption(HERO_SHOT)}</p>
            </div>

            {/* flanking words (one visual title on phones) */}
            <p
              aria-hidden
              className="fh-side fh-left fh-measure fh-flank mx-auto w-full max-lg:mt-8 [@media(max-height:640px)]:max-lg:mt-5 font-display text-[clamp(2.25rem,12.5vw,4.5rem)] leading-[0.95] font-bold tracking-[-0.045em] scene:opacity-0 sm:text-center lg:col-start-1 lg:row-start-1 lg:mx-0 lg:max-w-[270px] lg:justify-self-end lg:self-start lg:text-right lg:text-[clamp(2.75rem,4.6vw,4.5rem)]"
            >
              The season,
            </p>
            <div className="fh-side fh-right fh-measure fh-flank mx-auto flex w-full flex-col gap-7 scene:opacity-0 [@media(max-height:640px)]:gap-5 sm:items-center lg:col-start-3 lg:row-start-1 lg:mx-0 lg:max-w-[290px] lg:items-start lg:self-start">
              <p aria-hidden className="font-serif text-[clamp(2.4rem,13.5vw,4.75rem)] leading-[0.95] tracking-[-0.02em] text-night-accent italic lg:text-[clamp(3.25rem,5.3vw,5.25rem)]">
                framed.
              </p>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center lg:flex-col lg:items-start">
                <Link href="/register" className={buttonStyles({ variant: "inverse", size: "lg", className: "group h-12 px-5.5 text-[0.9375rem]" })}>
                  Enter the league
                  <ArrowRight aria-hidden className="size-4 transition-transform duration-(--dur-quick) group-hover:translate-x-1" />
                </Link>
                <Link
                  href="/register?invite=1"
                  className="inline-flex min-h-11 items-center justify-center rounded-control px-2 text-sm text-chalk/80 underline decoration-chalk/35 underline-offset-4 transition-colors duration-(--dur-instant) hover:text-chalk hover:decoration-night-accent lg:-ml-2 lg:justify-start"
                >
                  Join with invite code
                </Link>
              </div>
            </div>
          </div>

          {/* over the full-bleed plate only */}
          <div aria-hidden className="fh-copy absolute bottom-28 left-6 z-[2] hidden max-w-[calc(100%-48px)] flex-col gap-5 scene:flex lg:bottom-[112px] lg:left-[72px]">
            <p className="fh-in js-pre font-mono text-[11px] tracking-[0.16em] text-chalk/80 lg:text-xs">SEASON 3 · THE HOOMIES</p>
            <p className="fh-in js-pre max-w-[11ch] font-display text-[clamp(3.25rem,7.2vw,6.5rem)] leading-[0.9] font-bold tracking-[-0.045em] text-balance">
              The season, <span className="font-serif font-normal tracking-[-0.02em] italic">framed.</span>
            </p>
          </div>
          <div aria-hidden className="fh-cue absolute bottom-9 left-1/2 z-[2] hidden -translate-x-1/2 scene:block">
            <span className="fh-in js-pre flex flex-col items-center gap-2.5 font-mono text-[11px] tracking-[0.2em] text-chalk/75">
              SCROLL
              <span className="h-9 w-px bg-chalk/50" />
            </span>
          </div>
        </div>

        <div
          className={cn(
            "fh-wall relative z-0 mx-auto flex max-w-[1180px] flex-wrap items-center justify-center gap-x-12 gap-y-14 px-6 pt-10 pb-28",
            "scene:absolute scene:inset-x-0 scene:top-full scene:max-w-none scene:flex-col scene:flex-nowrap scene:gap-y-12 scene:pt-0 scene:pb-0 sm:scene:px-12",
            "scene:lg:block scene:lg:inset-x-auto scene:lg:top-auto scene:lg:bottom-0 scene:lg:left-1/2 scene:lg:h-[calc(900*var(--u))] scene:lg:w-[calc(1440*var(--u))] scene:lg:-translate-x-1/2 scene:lg:p-0",
          )}
        >
          {WALL.map((it, i) => (
            <WallPiece key={i} it={it} />
          ))}
        </div>
      </div>
    </section>
  );
}
