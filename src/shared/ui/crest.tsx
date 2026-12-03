import { cn } from "@/shared/lib/cn";

const SHIELD = "M24 2 L44 8 V24 C44 36 35 43 24 46 C13 43 4 36 4 24 V8 Z";

/**
 * Hoomies monogram: an "H" whose crossbar is the halfway line, centre circle on the spot.
 * Named groups so later tiers can animate parts (crest-shield, crest-h, crest-circle).
 */
export function HoomiesCrest({ className, title }: { className?: string; title?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={cn("size-8", className)} role={title ? "img" : undefined} aria-hidden={title ? undefined : true}>
      {title && <title>{title}</title>}
      <path className="crest-shield" d={SHIELD} fill="var(--color-primary)" />
      <g className="crest-h" stroke="var(--color-primary-ink)" strokeWidth="4" strokeLinecap="round" fill="none">
        <line x1="16" y1="13" x2="16" y2="35" />
        <line x1="32" y1="13" x2="32" y2="35" />
        <line x1="16" y1="24" x2="32" y2="24" strokeWidth="2.5" />
      </g>
      <circle className="crest-circle" cx="24" cy="24" r="4.5" fill="var(--color-primary)" stroke="var(--color-primary-ink)" strokeWidth="2.5" />
    </svg>
  );
}

/** Generated league/club crest: shield + 2-3 letter code. Not an imitation of any real club. */
export function TeamCrest({ code, color, className }: { code: string; color: string; className?: string }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden className={cn("size-9 shrink-0", className)}>
      <path d={SHIELD} fill={color} fillOpacity="0.16" stroke={color} strokeWidth="2" />
      <path d="M4 20 H44" stroke={color} strokeOpacity="0.35" strokeWidth="1.5" />
      <text
        x="24"
        y="30"
        textAnchor="middle"
        fontFamily="var(--font-display)"
        fontWeight="700"
        fontSize={code.length > 2 ? 12 : 15}
        fill={color}
        letterSpacing="-0.5"
      >
        {code}
      </text>
    </svg>
  );
}

export function Avatar({ initials, className, highlight }: { initials: string; className?: string; highlight?: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex size-8 shrink-0 items-center justify-center rounded-full border text-[0.6875rem] font-bold tracking-wide",
        highlight ? "border-primary bg-primary text-primary-ink" : "border-line bg-surface-hover text-fg",
        className,
      )}
    >
      {initials}
    </span>
  );
}
