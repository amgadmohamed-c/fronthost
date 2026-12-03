/**
 * The roll of film: seven celebration shots. The preloader develops them one per shutter click, the last
 * one is the hero plate, and the trophy wall hangs the rest (by index, see WALL in framed-hero.tsx:
 * index 3 hangs portrait, the others landscape).
 *
 * Photos live in `public/landing/celebrations/`. `focus` is the object-position that keeps the
 * subject in frame when a shot is cover-cropped (3:2 card, full bleed, wall prints). `credit` is
 * shown for openly licensed photos (Wikimedia Commons) as their licence requires.
 */
export type Celebration = {
  id: string;
  /** display name(s) for captions */
  who: string;
  what: string;
  src: string;
  focus: string;
  credit?: string;
};

export const CELEBRATIONS: readonly Celebration[] = [
  { id: "griezmann", who: "Griezmann", what: "the L dance", src: "/landing/celebrations/griezmann.jpg", focus: "50% 30%" },
  {
    id: "shakhtar",
    who: "Shakhtar",
    what: "champagne and confetti",
    src: "/landing/celebrations/shakhtar.jpg",
    focus: "50% 45%",
    credit: "Shakhtar: Oleg Dubyna, CC BY-SA 2.0",
  },
  {
    id: "pele",
    who: "Pelé",
    what: "carried off, 1970",
    src: "/landing/celebrations/pele.jpg",
    focus: "50% 25%",
    credit: "Pelé, 1970: Associated Press, public domain",
  },
  { id: "messi", who: "Messi", what: "the shirt", src: "/landing/celebrations/messi.jpg", focus: "50% 8%" },
  { id: "salah", who: "Salah", what: "the Anfield prayer", src: "/landing/celebrations/salah.webp", focus: "50% 35%" },
  { id: "ronaldo", who: "Ronaldo", what: "the Siuu, from behind", src: "/landing/celebrations/ronaldo.jpg", focus: "50% 30%" },
  {
    id: "ronaldo-siuu",
    who: "Cristiano Ronaldo",
    what: "the Siuu",
    src: "/landing/celebrations/ronaldo-siuu.jpg",
    focus: "64% 40%",
    credit: "Cristiano Ronaldo: YantsImages, CC BY-SA 4.0",
  },
];

/** The last frame on the roll becomes the hero plate. */
export const HERO_SHOT = CELEBRATIONS[CELEBRATIONS.length - 1]!;

export const caption = (c: Celebration) => `${c.who} — ${c.what}.`;
export const plateNo = (i: number) => String(i + 1).padStart(2, "0");
export const PHOTO_CREDITS = CELEBRATIONS.flatMap((c) => (c.credit ? [c.credit] : []));
