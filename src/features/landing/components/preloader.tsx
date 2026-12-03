"use client";

import { useRef, useState } from "react";
import { cn } from "@/shared/lib/cn";
import { buttonStyles } from "@/shared/ui";
import { CelebrationImage } from "./celebration-art";
import { CELEBRATIONS, plateNo } from "./celebrations";
import { gsap, MOTION, useGSAP } from "./gsap";
import { decideIntro, finishIntro } from "./intro";

const WORD = "HOOMIES".split("");
const LAST = CELEBRATIONS.length - 1;
/** one shot per letter */
const SHOT_S = 0.208;
const SHUT_S = 0.052;
const FIRST_OPEN_S = 0.104;
const HOLD_S = 0.45;
const HANDOFF_S = 1.2;
/** never hold the last frame longer than this waiting for assets */
const MAX_WAIT_MS = 3500;
/** iris twist at r = 0, degrees */
const TWIST = 40;

/** Everything the hero needs before the curtain lifts: fonts + every frame on the roll decoded (the optimised next/image files, not the originals). */
function assetsReady() {
  const photos = Array.from(document.querySelectorAll<HTMLImageElement>(".pl-inner img")).map((img) => img.decode().catch(() => undefined));
  const all = Promise.all([document.fonts?.ready, ...photos]).then(() => undefined);
  return Promise.race([all, new Promise<void>((r) => setTimeout(r, MAX_WAIT_MS))]);
}

/**
 * Camera-shutter preloader (every load of /, full motion only). A 3:2 card develops the seven
 * celebration shots: a six-blade iris snaps shut (~52ms), the frame changes behind it, it opens.
 * The outlined HOOMIES wordmark fills a letter per shot (the progress bar). Then the wordmark drops,
 * the card grows to full bleed with its image pushed to 1.18 and unmounts over the identical
 * FramedHero plate. Skip / Esc jump straight to the handoff.
 */
export function Preloader() {
  const root = useRef<HTMLDivElement>(null);
  const [shot, setShot] = useState({ i: 0, shut: true });
  const [gone, setGone] = useState(false);

  useGSAP(
    () => {
      const el = root.current!;
      const html = document.documentElement;
      if (html.dataset.intro === undefined) decideIntro();
      if (html.dataset.intro !== "on") {
        setGone(true);
        return;
      }
      const mm = gsap.matchMedia();
      mm.add(MOTION, () => {
        window.scrollTo(0, 0);
        const card = el.querySelector<HTMLElement>(".pl-card")!;
        const blades = gsap.utils.toArray<HTMLElement>(".pl-blade", el);
        const iris = { r: 0 };
        const openR = () => Math.hypot(card.offsetWidth, card.offsetHeight) / 2 + 2;
        const draw = () => {
          const R = openR();
          const twist = (1 - Math.min(iris.r, R) / R) * TWIST;
          blades.forEach((b, j) => (b.style.transform = `rotate(${60 * j + twist}deg) translate(${iris.r}px, -50%)`));
        };
        const shutter = (to: "open" | "shut") => gsap.to(iris, { r: to === "open" ? openR : 0, duration: SHUT_S, ease: "power2.inOut", onUpdate: draw });
        const ready = assetsReady();

        const tl = gsap.timeline();
        tl.call(() => setShot({ i: 0, shut: false }), [], FIRST_OPEN_S).add(shutter("open"), FIRST_OPEN_S);
        for (let k = 1; k <= LAST; k++) {
          const at = SHOT_S * k;
          tl.call(() => setShot({ i: k - 1, shut: true }), [], at)
            .add(shutter("shut"), at)
            .call(() => setShot({ i: k, shut: false }), [], at + SHUT_S)
            .add(shutter("open"), at + SHUT_S);
        }
        // hold the last frame until the hero's assets are in (capped)
        tl.addPause(SHOT_S * (LAST + 1), () => void ready.then(() => tl.play()));
        tl.addLabel("out", `+=${HOLD_S}`)
          .call(() => {
            setShot({ i: WORD.length, shut: false });
            // lift the card out of the column at its current rect, then grow it to the viewport
            const r = card.getBoundingClientRect();
            gsap.set(card, { position: "fixed", left: r.left, top: r.top, width: r.width, height: r.height });
          }, [], "out")
          .set(".pl-iris", { autoAlpha: 0 }, "out")
          .to(".pl-chrome", { autoAlpha: 0, duration: 0.3, ease: "power1.out" }, "out")
          .to(".pl-mark", { yPercent: 60, duration: 0.7, ease: "power3.inOut" }, "out")
          .to(".pl-mark", { autoAlpha: 0, duration: 0.5, ease: "power1.out" }, "out")
          .to(card, { left: 0, top: 0, width: () => el.clientWidth, height: () => el.clientHeight, borderRadius: 0, duration: HANDOFF_S, ease: "power3.inOut" }, "out")
          .to(".pl-inner", { scale: 1.18, duration: HANDOFF_S, ease: "power3.inOut" }, "out")
          .call(() => {
            finishIntro();
            setGone(true);
          });

        const skip = () => {
          if (tl.time() >= tl.labels.out!) return;
          iris.r = openR();
          draw();
          setShot({ i: LAST, shut: false });
          tl.seek("out", false).play();
        };
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && skip();
        el.addEventListener("pl-skip", skip);
        window.addEventListener("keydown", onKey);
        return () => {
          el.removeEventListener("pl-skip", skip);
          window.removeEventListener("keydown", onKey);
        };
      });
      // motion preference flipped to reduce mid-intro: drop the curtain at once
      mm.add("(prefers-reduced-motion: reduce)", () => {
        finishIntro();
        setGone(true);
      });
    },
    { scope: root },
  );

  if (gone) return null;
  const current = CELEBRATIONS[Math.min(shot.i, LAST)]!;
  const lit = shot.i + (shot.shut ? 0 : 1);
  const state = (j: number) => (j < shot.i ? "lit" : j === shot.i && !shot.shut ? "now" : "off");

  return (
    <div
      ref={root}
      className="fixed inset-x-0 top-0 z-[60] hidden h-svh overflow-hidden bg-night-deep text-chalk [:root[data-intro=on]_&]:block"
      style={{ "--card-w": "max(220px, min(640px, calc(100vw - 48px), calc((100svh - 330px) * 1.5)))" } as React.CSSProperties}
    >
      <div className="flex h-full flex-col items-center justify-center px-6 pt-[clamp(0px,6svh,56px)]">
        <p className="pl-chrome mb-3.5 flex w-(--card-w) justify-between font-mono text-[10px] tracking-[0.14em] text-chalk/65 sm:text-[11px]">
          <span className="inline-flex items-center gap-2">
            <span className="size-[7px] rounded-full bg-night-accent" />
            FR {plateNo(Math.min(shot.i, LAST))}/{plateNo(LAST)}
          </span>
          <span>
            1/2000 · ƒ2.8<span className="max-sm:hidden"> · ISO 800</span>
          </span>
        </p>

        <div className="relative aspect-[3/2] w-(--card-w)">
          <div className="pl-card absolute inset-0 z-10 overflow-hidden rounded-[2px] bg-print">
            <div className="pl-inner absolute inset-0 origin-[50%_42%] [transform:scale(1.06)]">
              {CELEBRATIONS.map((c, k) => (
                <div key={c.id} className={cn("absolute inset-0", k !== Math.min(shot.i, LAST) && "invisible")}>
                  <CelebrationImage shot={c} sizes={k === LAST ? "100vw" : "(min-width: 1024px) 45vw, 90vw"} preload />
                </div>
              ))}
            </div>
            <div className="film-grain absolute inset-0" />
            {/* the iris: six blades, closed at r = 0 */}
            <div aria-hidden className="pl-iris pointer-events-none absolute inset-0 overflow-hidden">
              {Array.from({ length: 6 }, (_, j) => (
                <div
                  key={j}
                  className="pl-blade absolute top-1/2 left-1/2 aspect-square w-[calc(var(--card-w)*1.25)] origin-top-left border-l-[1.5px] border-shutter-edge bg-shutter"
                  style={{ transform: `rotate(${60 * j + TWIST}deg) translate(0px, -50%)` }}
                />
              ))}
            </div>
          </div>
        </div>

        <div
          role="progressbar"
          aria-label="Loading Hoomies"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round((Math.min(lit, WORD.length) / WORD.length) * 100)}
          className="mt-[clamp(12px,2.8svh,25px)] w-full overflow-hidden"
        >
          <p className="pl-mark flex justify-center font-display text-[max(56px,min(176px,21.5vw,20svh))] leading-none font-bold tracking-[-0.05em] [--stroke:1.2px] sm:[--stroke:1.5px]">
            {WORD.map((ch, j) => (
              <span key={j} data-state={state(j)} className="mark-letter">
                {ch}
              </span>
            ))}
          </p>
        </div>
      </div>

      <p className="pl-chrome absolute bottom-7 left-5 font-mono text-[10px] tracking-[0.14em] text-chalk/60 sm:bottom-8 sm:left-10 sm:text-[11px] sm:tracking-[0.16em]">
        {`${current.who}, ${current.what}`.toUpperCase()}
      </p>
      <button
        type="button"
        onClick={(e) => e.currentTarget.dispatchEvent(new Event("pl-skip", { bubbles: true }))}
        className={buttonStyles({ variant: "inverse-outline", className: "pl-chrome absolute top-6 right-5 text-sm font-medium sm:top-auto sm:right-10 sm:bottom-5" })}
      >
        Skip
      </button>
    </div>
  );
}
