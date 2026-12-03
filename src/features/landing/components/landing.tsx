import { BallJourney } from "./ball-journey";
import { BuildFive } from "./build-five";
import { FramedHero } from "./framed-hero";
import { Hero } from "./hero";
import { INTRO_SCRIPT } from "./intro";
import { Kickoff } from "./kickoff";
import { Matchday } from "./matchday";
import { PassingMove } from "./passing-move";
import { Preloader } from "./preloader";
import { TableRace } from "./table-race";

/**
 * Scroll story: camera-shutter preloader (every load) → the season, framed (pinned plate + trophy wall)
 * → hero penalty game → kick-off → build your five (pinned card scene) → every pass → the table (pinned) → matchday.
 * One ball (BallJourney, mounted last so every section's ScrollTriggers exist) travels the whole page.
 * Every section renders its final state in markup; GSAP (client, only on /) replays it under no-preference motion.
 */
export function Landing() {
  return (
    <div data-landing className="group/landing overflow-x-clip">
      {/* decides before first paint whether the preloader plays (sets data-intro on <html>) */}
      <script dangerouslySetInnerHTML={{ __html: INTRO_SCRIPT }} />
      <Preloader />
      <FramedHero />
      <Hero />
      <Kickoff />
      <BuildFive />
      <PassingMove />
      <TableRace />
      <Matchday />
      <BallJourney />
    </div>
  );
}
