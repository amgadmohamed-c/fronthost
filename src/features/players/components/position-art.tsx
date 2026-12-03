import { useId, type ReactNode } from "react";
import { cn } from "@/shared/lib/cn";
import type { PositionArt as ArtKey } from "../domain/positions";

/*
 * Market picker posters: flat cut-paper art in three night tones (night, night-accent, chalk) with a
 * chalk rim on every cut piece and a hard night "paper shadow" offset behind the subject.
 * viewBox 0 0 200 260, overflow visible: the top ~40 units are meant to break out of the poster frame.
 * Classes the poster drives: .art-back (drifts down on hover), .art-front (lifts), .hover-draw (pathLength=1 lines).
 */

const NIGHT = "var(--color-night)";
const LINE = "var(--color-night-line)";
const MINT = "var(--color-night-accent)";
const CHALK = "var(--color-chalk)";
const RIM = { stroke: CHALK, strokeWidth: 2.5, strokeLinejoin: "round", strokeLinecap: "round" } as const;
const MOVE = "transition-transform duration-(--dur-standard) ease-out-expo";
const BACK = cn("art-back", MOVE, "group-hover/poster:translate-y-1 group-focus-visible/poster:translate-y-1");
const FRONT = cn("art-front", MOVE, "group-hover/poster:-translate-y-2 group-focus-visible/poster:-translate-y-2");

const pt = (cx: number, cy: number, r: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as const;
};
const poly = (cx: number, cy: number, r: number, start: number, n = 5) =>
  Array.from({ length: n }, (_, k) => pt(cx, cy, r, start + (360 / n) * k).map((v) => v.toFixed(1)).join(" ")).join(" ");

/** Classic panel ball: chalk shell, night centre pentagon, five clipped rim patches and seams. */
function Ball({ cx, cy, r, spin = 0 }: { cx: number; cy: number; r: number; spin?: number }) {
  const id = useId();
  return (
    <g>
      <circle cx={cx + 3} cy={cy + 4} r={r} fill={NIGHT} />
      <clipPath id={id}>
        <circle cx={cx} cy={cy} r={r} />
      </clipPath>
      <circle cx={cx} cy={cy} r={r} fill={CHALK} />
      <g clipPath={`url(#${id})`} fill={NIGHT} stroke={NIGHT} strokeWidth={r * 0.05} strokeLinejoin="round">
        <polygon points={poly(cx, cy, r * 0.34, -90 + spin)} />
        {[0, 1, 2, 3, 4].map((k) => {
          const [px, py] = pt(cx, cy, r * 1.02, -54 + spin + k * 72);
          const [ax, ay] = pt(cx, cy, r * 0.34, -90 + spin + k * 72);
          const [bx, by] = pt(cx, cy, r * 0.74, -90 + spin + k * 72);
          return (
            <g key={k}>
              <polygon points={poly(px, py, r * 0.36, 90 + spin + k * 72)} />
              <line x1={ax} y1={ay} x2={bx} y2={by} fill="none" />
            </g>
          );
        })}
      </g>
      <circle cx={cx} cy={cy} r={r} fill="none" {...RIM} />
    </g>
  );
}

/** A football boot in profile, toe to +x, sole on y=0, studs below. Origin = ankle/heel base. */
function Boot({ transform }: { transform: string }) {
  const upper = "M-30 0 L-31 -20 Q-30 -31 -19 -31 L-4 -28 Q2 -22 12 -20 Q33 -17 43 -9 Q49 -3 45 0 Z";
  return (
    <g transform={transform}>
      <path d={upper} fill={NIGHT} transform="translate(3 4)" />
      {[-25, -13, 9, 21, 33].map((x) => (
        <rect key={x} x={x} y={4} width={6} height={8} rx={1.5} fill={CHALK} />
      ))}
      <rect x={-33} y={-1} width={81} height={7} rx={3.5} fill={CHALK} />
      <path d={upper} fill={NIGHT} {...RIM} />
      <path d="M-24 -9 Q2 -16 34 -8" fill="none" stroke={MINT} strokeWidth={4} strokeLinecap="round" />
      <g stroke={CHALK} strokeWidth={2} strokeLinecap="round">
        <line x1={0} y1={-26} x2={3} y2={-20} />
        <line x1={8} y1={-24} x2={10} y2={-18} />
        <line x1={16} y1={-22} x2={17} y2={-16} />
      </g>
    </g>
  );
}

/** Sock + shin as a rimmed capsule with night hoops. */
function Leg({ x1, y1, x2, y2, w = 24 }: { x1: number; y1: number; x2: number; y2: number; w?: number }) {
  const l = { x1, y1, x2, y2, strokeLinecap: "round" as const, fill: "none" };
  return (
    <g>
      <line {...l} transform="translate(3 4)" stroke={NIGHT} strokeWidth={w} />
      <line {...l} stroke={CHALK} strokeWidth={w + 5} />
      <line {...l} stroke={MINT} strokeWidth={w} />
      <line {...l} stroke={NIGHT} strokeWidth={w} strokeLinecap="butt" strokeDasharray="7 13" strokeDashoffset={-10} />
    </g>
  );
}

/** One goalkeeper glove, palm to the viewer, thumb on +x. Origin = wrist centre. */
function Glove({ transform }: { transform: string }) {
  const fingers = [
    { x: -19, h: 27, r: -12 },
    { x: -7, h: 35, r: -4 },
    { x: 5, h: 39, r: 3 },
    { x: 17, h: 34, r: 10 },
  ];
  const body = (
    <>
      <path d="M-22 18 L-34 140 L32 140 L22 18 Z" />
      {fingers.map((f) => (
        <rect key={f.x} x={f.x - 6} y={-42 - f.h} width={12} height={f.h + 10} rx={6} transform={`rotate(${f.r} ${f.x} -42)`} />
      ))}
      <rect x={-6.5} y={-30} width={13} height={34} rx={6.5} transform="translate(22 -14) rotate(38)" />
      <rect x={-25} y={-47} width={50} height={52} rx={14} />
    </>
  );
  return (
    <g transform={transform}>
      <g fill={NIGHT} transform="translate(4 5)">{body}</g>
      {/* sleeve */}
      <path d="M-22 18 L-34 140 L32 140 L22 18 Z" fill={NIGHT} {...RIM} />
      <path d="M-4 22 L-8 140" stroke={MINT} strokeWidth={5} />
      {fingers.map((f) => (
        <rect key={f.x} x={f.x - 6} y={-42 - f.h} width={12} height={f.h + 10} rx={6} transform={`rotate(${f.r} ${f.x} -42)`} fill={MINT} {...RIM} />
      ))}
      <rect x={-6.5} y={-30} width={13} height={34} rx={6.5} transform="translate(22 -14) rotate(38)" fill={MINT} {...RIM} />
      <rect x={-25} y={-47} width={50} height={52} rx={14} fill={MINT} {...RIM} />
      {/* latex palm + grip seams */}
      <rect x={-17} y={-39} width={34} height={31} rx={9} fill={CHALK} />
      <g stroke={NIGHT} strokeWidth={1.6} strokeLinecap="round">
        <line x1={-11} y1={-31} x2={11} y2={-31} />
        <line x1={-11} y1={-24} x2={11} y2={-24} />
        <line x1={-11} y1={-17} x2={11} y2={-17} />
      </g>
      {/* cuff + strap */}
      <rect x={-23} y={-1} width={46} height={22} rx={5} fill={NIGHT} {...RIM} />
      <rect x={-23} y={5} width={46} height={8} rx={2} fill={MINT} {...RIM} />
    </g>
  );
}

function GlovesArt() {
  const id = useId();
  const mesh: ReactNode[] = [];
  for (let k = -260; k < 240; k += 15) {
    mesh.push(<line key={`a${k}`} x1={k} y1={36} x2={k + 230} y2={266} />, <line key={`b${k}`} x1={k + 230} y1={36} x2={k} y2={266} />);
  }
  return (
    <>
      <g className={BACK}>
        <clipPath id={id}>
          <rect x={16} y={38} width={168} height={230} />
        </clipPath>
        <g clipPath={`url(#${id})`} stroke={LINE} strokeWidth={1.5}>
          {mesh}
        </g>
        <path d="M14 270 V34 H186 V270" fill="none" stroke={NIGHT} strokeWidth={10} transform="translate(3 4)" />
        <path d="M14 270 V34 H186 V270" fill="none" stroke={CHALK} strokeWidth={10} strokeLinejoin="round" />
        <path d="M14 270 V34 H186 V270" fill="none" stroke={LINE} strokeWidth={5} strokeLinejoin="round" />
      </g>
      <g className={FRONT}>
        <Glove transform="translate(62 174) rotate(-21) scale(1.1)" />
        <Glove transform="translate(138 174) scale(-1 1) rotate(-21) scale(1.1)" />
        <Ball cx={100} cy={48} r={25} spin={8} />
        <g fill="none" stroke={MINT} strokeWidth={3} strokeLinecap="round">
          <path className="hover-draw" pathLength={1} d="M58 40 A44 44 0 0 1 74 10" />
          <path className="hover-draw" pathLength={1} d="M142 40 A44 44 0 0 0 126 10" />
        </g>
        <g stroke={CHALK} strokeWidth={2.5} strokeLinecap="round">
          <line x1={100} y1={14} x2={100} y2={4} />
          <line x1={84} y1={18} x2={78} y2={10} />
          <line x1={116} y1={18} x2={122} y2={10} />
        </g>
      </g>
    </>
  );
}

function TackleArt() {
  const shield = "M28 24 H172 V92 C172 150 138 178 100 196 C62 178 28 150 28 92 Z";
  return (
    <>
      <g className={BACK}>
        <path d={shield} fill={NIGHT} transform="translate(4 5)" />
        <path d={shield} fill={NIGHT} {...RIM} strokeWidth={3} />
        <path d={shield} fill="none" stroke={LINE} strokeWidth={3} transform="translate(100 108) scale(0.78) translate(-100 -108)" />
        <path d="M60 60 H140 M60 76 H140" stroke={LINE} strokeWidth={3} strokeLinecap="round" />
        {/* the block: a slash straight through the wall, breaking the frame */}
        <polygon points="31,18 49,2 179,157 161,173" fill={NIGHT} transform="translate(4 5)" />
        <polygon points="31,18 49,2 179,157 161,173" fill={MINT} {...RIM} />
        <path className="hover-draw" pathLength={1} d="M46 16 L166 160" stroke={CHALK} strokeWidth={2} strokeLinecap="round" />
      </g>
      <g className={FRONT}>
        <path d="M-12 206 L30 198 L46 262 L-12 266 Z" fill={NIGHT} {...RIM} />
        <Leg x1={8} y1={232} x2={84} y2={214} />
        <Boot transform="translate(92 214) rotate(-22) scale(1.05)" />
        <Ball cx={168} cy={230} r={17} spin={20} />
        <g stroke={MINT} strokeWidth={3} strokeLinecap="round">
          <line x1={140} y1={214} x2={148} y2={218} />
          <line x1={138} y1={226} x2={147} y2={227} />
          <line x1={141} y1={238} x2={149} y2={235} />
        </g>
        {/* kicked-up turf */}
        <g fill={CHALK}>
          <polygon points="40,244 47,236 49,246" />
          <polygon points="58,250 62,241 67,249" />
          <polygon points="26,250 30,243 34,252" />
        </g>
        <g fill={MINT}>
          <polygon points="50,232 55,226 57,234" />
          <polygon points="70,244 76,238 77,247" />
        </g>
        <path className="hover-draw" pathLength={1} d="M2 256 C60 248 120 246 198 251" fill="none" stroke={CHALK} strokeWidth={2.5} strokeLinecap="round" />
      </g>
    </>
  );
}

function CompassArt() {
  const C = { x: 100, y: 172 };
  const point = (deg: number, r: number, w: number) => {
    const [tx, ty] = pt(C.x, C.y, r, deg);
    const [lx, ly] = pt(C.x, C.y, w, deg - 90);
    const [rx, ry] = pt(C.x, C.y, w, deg + 90);
    return { tip: `${tx},${ty}`, left: `${lx},${ly}`, right: `${rx},${ry}` };
  };
  const long = [-90, 0, 90, 180].map((d) => point(d, 84, 15));
  const short = [-45, 45, 135, 225].map((d) => point(d, 50, 11));
  const centre = `${C.x},${C.y}`;
  const targets = [
    { x: 28, y: 118 },
    { x: 178, y: 128 },
    { x: 46, y: 248 },
  ];
  const head =
    "M86 100 C80 84 72 66 76 46 C80 22 104 8 124 16 C138 22 144 36 142 50 L146 60 C148 64 150 70 152 73 C153 76 149 77 146 78 C147 81 147 83 145 85 C146 88 145 91 141 92 C140 98 136 101 128 101 L127 110 Z";
  const shoulders = "M38 142 C42 120 62 106 88 102 L127 104 C148 108 164 122 168 142 Z";
  return (
    <>
      <g className={BACK}>
        <circle cx={C.x} cy={C.y} r={68} fill="none" stroke={LINE} strokeWidth={2} />
        <g stroke={LINE} strokeWidth={2} strokeLinecap="round">
          {Array.from({ length: 24 }, (_, k) => {
            const [ax, ay] = pt(C.x, C.y, 72, k * 15);
            const [bx, by] = pt(C.x, C.y, k % 2 ? 76 : 80, k * 15);
            return <line key={k} x1={ax} y1={ay} x2={bx} y2={by} />;
          })}
        </g>
        {short.map((p, k) => (
          <g key={k}>
            <polygon points={`${centre} ${p.tip} ${p.left}`} fill={LINE} />
            <polygon points={`${centre} ${p.tip} ${p.right}`} fill={NIGHT} />
          </g>
        ))}
        {long.map((p, k) => (
          <g key={k}>
            <polygon points={`${centre} ${p.left} ${p.tip} ${p.right}`} fill={NIGHT} transform="translate(3 4)" />
            <polygon points={`${centre} ${p.tip} ${p.left}`} fill={MINT} />
            <polygon points={`${centre} ${p.tip} ${p.right}`} fill={NIGHT} />
            <polygon points={`${centre} ${p.left} ${p.tip} ${p.right}`} fill="none" {...RIM} strokeWidth={2} />
          </g>
        ))}
      </g>
      <g className={FRONT}>
        {/* passing lanes from the ball to three runners */}
        <g fill="none" stroke={CHALK} strokeWidth={2.5} strokeLinecap="round">
          {targets.map((t, k) => (
            <path key={k} className="hover-draw" pathLength={1} d={`M${C.x} ${C.y} L${t.x} ${t.y}`} style={{ animationDelay: `${k * 80}ms` }} />
          ))}
        </g>
        {targets.map((t, k) => (
          <g key={k}>
            <circle cx={t.x} cy={t.y} r={12} fill="none" stroke={LINE} strokeWidth={2} />
            <circle cx={t.x} cy={t.y} r={6.5} fill={MINT} {...RIM} strokeWidth={2} />
          </g>
        ))}
        <Ball cx={C.x} cy={C.y} r={18} spin={-12} />
        {/* the scanning head: shoulders, profile turned over the shoulder, scan arcs */}
        <path d={shoulders} fill={NIGHT} transform="translate(4 5)" />
        <path d={head} fill={NIGHT} transform="translate(4 5)" />
        <path d={shoulders} fill={MINT} {...RIM} />
        <path d="M112 104 L120 120 L128 105" fill="none" stroke={NIGHT} strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" />
        <path d={head} fill={NIGHT} {...RIM} />
        <path d="M101 50 C93 50 93 64 101 64" fill="none" stroke={CHALK} strokeWidth={2.5} strokeLinecap="round" />
        <g fill="none" strokeWidth={3} strokeLinecap="round">
          <path className="hover-draw" pathLength={1} d="M160 36 A44 44 0 0 1 164 88" stroke={MINT} />
          <path className="hover-draw" pathLength={1} d="M172 24 A60 60 0 0 1 178 98" stroke={CHALK} style={{ animationDelay: "90ms" }} />
          <path className="hover-draw" pathLength={1} d="M64 28 A50 50 0 0 0 58 84" stroke={MINT} style={{ animationDelay: "180ms" }} />
        </g>
      </g>
    </>
  );
}

function StrikeArt() {
  const verticals = [52, 72, 92, 112, 132, 152];
  const horizontals = [40, 58, 76, 94, 112];
  return (
    <>
      <g className={BACK}>
        {/* the net bulging toward the top corner */}
        <g fill="none" stroke={LINE} strokeWidth={1.8}>
          {verticals.map((x) => (
            <path key={x} d={`M${x} 24 Q${x + (x - 34) * 0.32} 76 ${x} 126`} />
          ))}
          {horizontals.map((y) => (
            <path key={y} d={`M38 ${y} Q110 ${y - (130 - y) * 0.3} 178 ${y}`} />
          ))}
        </g>
        <path d="M30 20 H180 V132" fill="none" stroke={NIGHT} strokeWidth={10} transform="translate(3 4)" />
        <path d="M30 20 H180 V132" fill="none" stroke={CHALK} strokeWidth={10} strokeLinejoin="round" strokeLinecap="round" />
        <path d="M30 20 H180 V132" fill="none" stroke={LINE} strokeWidth={5} strokeLinejoin="round" strokeLinecap="round" />
      </g>
      <g className={FRONT}>
        {/* the speed-slash: ball path out through the top corner of the frame */}
        <polygon points="86,178 145,74 216,-22 157,82" fill={NIGHT} transform="translate(4 5)" />
        <polygon points="86,178 145,74 216,-22 157,82" fill={CHALK} />
        <path d="M100 160 L204 -6" stroke={NIGHT} strokeWidth={1.5} strokeLinecap="round" />
        <g stroke={MINT} strokeWidth={3} strokeLinecap="round" fill="none">
          <path className="hover-draw" pathLength={1} d="M110 204 L176 102" />
          <path className="hover-draw" pathLength={1} d="M70 150 L118 74" style={{ animationDelay: "90ms" }} />
        </g>
        <path d="M-14 222 L24 234 L10 272 L-14 272 Z" fill={NIGHT} {...RIM} />
        <Leg x1={4} y1={262} x2={54} y2={200} />
        <Boot transform="translate(58 198) rotate(16) scale(1.05)" />
        <Ball cx={100} cy={182} r={22} spin={30} />
        {/* impact shards at the laces */}
        <g fill={MINT} {...RIM} strokeWidth={1.8}>
          <polygon points="74,160 80,150 84,163" />
          <polygon points="64,176 52,172 64,168" />
        </g>
        <g fill={CHALK}>
          <polygon points="88,152 90,142 95,153" />
          <polygon points="122,206 132,210 122,213" />
        </g>
      </g>
    </>
  );
}

const ART: Record<ArtKey, () => ReactNode> = { gloves: GlovesArt, tackle: TackleArt, compass: CompassArt, strike: StrikeArt };

export function PositionArt({ art, className }: { art: ArtKey; className?: string }) {
  const Art = ART[art];
  return (
    <svg aria-hidden viewBox="0 0 200 260" overflow="visible" className={cn("overflow-visible", className)}>
      <Art />
    </svg>
  );
}
