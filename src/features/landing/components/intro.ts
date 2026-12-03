/**
 * Preloader handshake. `data-intro` on <html>: "on" = the preloader is playing (overlay shown, scroll
 * locked), "off" = no intro (reduced motion, no JS, or it finished). It plays on every load of /.
 * The decision runs inline before first paint (INTRO_SCRIPT in landing.tsx) so the overlay never flashes
 * in or out; client-side navigations to / fall back to `decideIntro()`.
 */

/** Inline twin of `decideIntro` (keep the two in sync). */
export const INTRO_SCRIPT = `try{var d=document.documentElement;d.dataset.intro=(matchMedia("(prefers-reduced-motion: reduce)").matches||!matchMedia("(scripting: enabled)").matches)?"off":"on";if(d.dataset.intro==="on"){history.scrollRestoration="manual";scrollTo(0,0)}}catch(e){document.documentElement.dataset.intro="off"}`;

export function decideIntro() {
  const d = document.documentElement;
  try {
    const skip = matchMedia("(prefers-reduced-motion: reduce)").matches || !matchMedia("(scripting: enabled)").matches;
    d.dataset.intro = skip ? "off" : "on";
    if (!skip) {
      // a reload would otherwise restore the old scroll position under the overlay
      history.scrollRestoration = "manual";
      scrollTo(0, 0);
    }
  } catch {
    d.dataset.intro = "off";
  }
}

export const introPlaying = () => typeof document !== "undefined" && document.documentElement.dataset.intro === "on";

const waiting = new Set<() => void>();

/** Run `cb` once the intro has handed off (immediately if none is playing). Returns an unsubscribe. */
export function whenIntroDone(cb: () => void) {
  if (!introPlaying()) {
    cb();
    return () => {};
  }
  waiting.add(cb);
  return () => void waiting.delete(cb);
}

export function finishIntro() {
  document.documentElement.dataset.intro = "off";
  waiting.forEach((cb) => cb());
  waiting.clear();
}
