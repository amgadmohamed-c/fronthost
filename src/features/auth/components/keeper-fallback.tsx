import { cn } from "@/shared/lib/cn";

const K = { skin: "#E2AE86", shade: "#CB916A", night: "#0E2A1D", kit: "#C77C1A", kitLight: "#E09A3E", glove: "#1F7A4D", ink: "#111613", cheek: "#E8957A" };

function Arm({ side }: { side: -1 | 1 }) {
  return (
    <g transform={`translate(${200 + 58 * side} 232) rotate(${-10.31 * side})`}>
      <rect x="-15" y="-8" width="30" height="48" rx="14" fill={K.kit} />
      <rect x="-11" y="27" width="22" height="34" rx="10" fill={K.skin} />
      <rect x="-17" y="56" width="34" height="12" rx="5" fill="#fff" />
      <rect x="-7" y="64" width="14" height="24" rx="7" fill={K.glove} transform={`translate(${-18 * side} 0) rotate(${28.6 * side} 0 76)`} />
      <rect x="-22" y="63" width="44" height="46" rx="18" fill={K.glove} />
    </g>
  );
}

/** Static goalkeeper (idle pose of keeper.riv). Shown for reduced motion, while Rive loads, or if it fails. */
export function KeeperFallback({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 440" aria-hidden className={cn("size-full", className)}>
      <ellipse cx="200" cy="422" rx="88" ry="9" fill={K.night} fillOpacity="0.12" />
      {[-1, 1].map((s) => (
        <g key={s}>
          <rect x={200 + 26 * s - 12} y="349" width="24" height="50" rx="8" fill={K.skin} />
          <rect x={200 + 26 * s - 13} y="380" width="26" height="32" rx="6" fill={K.kit} />
          <ellipse cx={200 + 30 * s} cy="414" rx="23" ry="9" fill={K.ink} />
        </g>
      ))}
      <rect x="144" y="322" width="112" height="40" rx="12" fill={K.night} />
      <rect x="138" y="212" width="124" height="120" rx="40" fill={K.kit} />
      <rect x="138" y="273" width="124" height="14" fill={K.kitLight} />
      <ellipse cx="200" cy="214" rx="22" ry="8" fill={K.night} />
      <g transform="translate(200 165)">
        <ellipse cx="-50" cy="4" rx="10" ry="12" fill={K.shade} />
        <ellipse cx="50" cy="4" rx="10" ry="12" fill={K.shade} />
        <ellipse rx="52" ry="50" fill={K.skin} />
        <path d="M-55 -2 C-55 -36 -36 -58 0 -58 C36 -58 55 -36 55 -2 C32 -22 18 -30 0 -30 C-18 -30 -32 -22 -55 -2 Z" fill={K.night} />
        <ellipse cx="-32" cy="14" rx="7" ry="5" fill={K.cheek} fillOpacity="0.4" />
        <ellipse cx="32" cy="14" rx="7" ry="5" fill={K.cheek} fillOpacity="0.4" />
        <path d="M-12 20 Q0 29 12 20" fill="none" stroke={K.ink} strokeWidth="4" strokeLinecap="round" />
        {[-18, 18].map((x) => (
          <g key={x}>
            <ellipse cx={x} cy="-2" rx="11.5" ry="12" fill="#fff" />
            <circle cx={x} cy="-1" r="5.5" fill={K.ink} />
            <rect x={x - 8} y="-22.5" width="16" height="5" rx="2.5" fill={K.night} transform={`rotate(${x < 0 ? -7 : 7} ${x} -20)`} />
          </g>
        ))}
      </g>
      <Arm side={-1} />
      <Arm side={1} />
    </svg>
  );
}
