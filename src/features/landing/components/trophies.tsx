/** Trophy-wall silverware. Decorative, token-coloured (gold family + pitch green ribbon + mat white). */
type Props = { className?: string };

export function Cup({ className }: Props) {
  return (
    <svg aria-hidden viewBox="0 0 100 120" className={className}>
      <path d="M25 10 H75 V40 C75 62 62 74 50 74 C38 74 25 62 25 40 Z" className="fill-gold" />
      <path d="M25 18 H12 C12 38 18 46 27 50" fill="none" strokeWidth="5" className="stroke-gold" />
      <path d="M75 18 H88 C88 38 82 46 73 50" fill="none" strokeWidth="5" className="stroke-gold" />
      <path d="M34 16 V38 C34 52 40 60 46 64" fill="none" strokeWidth="3" strokeLinecap="round" opacity="0.7" className="stroke-gold-light" />
      <rect x="45" y="74" width="10" height="18" className="fill-gold-deep" />
      <rect x="32" y="92" width="36" height="8" rx="2" className="fill-gold" />
      <rect x="26" y="100" width="48" height="16" rx="2" className="fill-gold-ink" />
      <rect x="36" y="106" width="28" height="3" className="fill-gold" />
    </svg>
  );
}

export function Medal({ className }: Props) {
  return (
    <svg aria-hidden viewBox="0 0 100 140" className={className}>
      <path d="M30 0 H50 L62 60 H42 Z" className="fill-primary" />
      <path d="M70 0 H50 L38 60 H58 Z" className="fill-mat" />
      <rect x="42" y="56" width="16" height="8" rx="2" className="fill-gold-deep" />
      <circle cx="50" cy="98" r="36" className="fill-gold" />
      <circle cx="50" cy="98" r="27" fill="none" strokeWidth="3" className="stroke-gold-deep" />
      <polygon points="50,80 55,92 68,92 57.5,100 61.5,113 50,105 38.5,113 42.5,100 32,92 45,92" className="fill-gold-deep" />
    </svg>
  );
}

export function Shield({ className }: Props) {
  return (
    <svg aria-hidden viewBox="0 0 100 120" className={className}>
      <path d="M50 6 L86 18 V50 C86 74 70 90 50 98 C30 90 14 74 14 50 V18 Z" className="fill-gold" />
      <path d="M50 14 L78 24 V50 C78 68 66 81 50 88" fill="none" strokeWidth="3" opacity="0.6" className="stroke-gold-light" />
      <circle cx="50" cy="48" r="16" fill="none" strokeWidth="3" className="stroke-gold-ink" />
      <polygon points="50,40 57,45 54.5,53 45.5,53 43,45" className="fill-gold-ink" />
      <rect x="30" y="102" width="40" height="14" rx="2" className="fill-gold-ink" />
    </svg>
  );
}
