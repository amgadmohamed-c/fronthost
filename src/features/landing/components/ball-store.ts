/**
 * The landing's one ball. A single fixed overlay (BallJourney) draws it; sections only tween these
 * numbers with GSAP and never move a ball element themselves.
 *
 * Position = journey stop/leg (scroll) + owner offset (hero penalty, matchday shot).
 */
export const ball = {
  /** displayed journey position: integer = resting on stop `STOPS[j]`, fraction = travelling (read-only for sections) */
  j: 0,
  /** owner offset from the current stop, px / scale / deg / opacity */
  ox: 0,
  oy: 0,
  os: 1,
  orot: 0,
  go: 1,
  /** section fx (Build your five morph): opacity, extra scale, Y flip in deg */
  fade: 1,
  grow: 1,
  flip: 0,
  /** whoever is kicking the ball right now; released (ball returns to its stop) as soon as the page scrolls */
  owner: null as null | { release: () => void },
  claimY: 0,
};

/** Stops in page order. Each is a `<BallStop id>` whose box is the ball's centre and diameter there. */
export const STOPS = ["hero", "kickoff", "five", "five-captain", "pm-0", "pm-1", "pm-2", "pm-3", "pm-4", "race", "matchday"] as const;
export type StopId = (typeof STOPS)[number];
export const stopIndex = (id: StopId) => STOPS.indexOf(id);

/** True while the ball rests on `id` (so an owner may kick it). */
export const restingOn = (id: StopId) => Math.abs(ball.j - stopIndex(id)) < 0.02;

export function claim(release: () => void) {
  ball.owner = { release };
  ball.claimY = typeof window === "undefined" ? 0 : window.scrollY;
}
export function releaseBall() {
  const o = ball.owner;
  ball.owner = null;
  o?.release();
}
