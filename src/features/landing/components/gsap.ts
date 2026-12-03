"use client";

/**
 * GSAP setup for the landing page only (imported solely by /'s client components, so it never
 * ships to the app routes). Plugins register once at module level on the client.
 */
import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import { Flip } from "gsap/Flip";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP, ScrollTrigger, MotionPathPlugin, DrawSVGPlugin, SplitText, Flip);
}

export { Flip, gsap, ScrollTrigger, SplitText, useGSAP };

/** Full motion. Under reduced motion nothing is registered and the static end-state markup shows. */
export const MOTION = "(prefers-reduced-motion: no-preference)";
/** Cursor toys (ball, magnetic CTAs) only for a real mouse. */
export const FINE_POINTER = `${MOTION} and (hover: hover) and (pointer: fine)`;

/** Magnetic pull toward the cursor. Returns a cleanup. */
export function magnetize(el: HTMLElement, strength = 0.3) {
  const xTo = gsap.quickTo(el, "x", { duration: 0.5, ease: "power3" });
  const yTo = gsap.quickTo(el, "y", { duration: 0.5, ease: "power3" });
  const move = (e: PointerEvent) => {
    const r = el.getBoundingClientRect();
    xTo((e.clientX - r.left - r.width / 2) * strength);
    yTo((e.clientY - r.top - r.height / 2) * strength);
  };
  const leave = () => {
    xTo(0);
    yTo(0);
  };
  el.addEventListener("pointermove", move);
  el.addEventListener("pointerleave", leave);
  return () => {
    el.removeEventListener("pointermove", move);
    el.removeEventListener("pointerleave", leave);
    gsap.set(el, { x: 0, y: 0 });
  };
}
