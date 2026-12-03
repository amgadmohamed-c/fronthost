/** Prices are fantasy credits in millions (salaries), 2 decimals, e.g. 9.24 -> "9.24m". */
export const formatPrice = (value: number) => `${value.toFixed(2)}m`;

export const formatSigned = (value: number, digits = 1) =>
  `${value > 0 ? "+" : value < 0 ? "−" : "±"}${Math.abs(value).toFixed(digits)}`;

export const ordinal = (n: number) => {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] ?? s[v] ?? s[0]}`;
};

/** Relative deadline copy, e.g. "2d 4h" / "45m". */
export function timeUntil(iso: string, now = Date.now()) {
  const ms = new Date(iso).getTime() - now;
  if (ms <= 0) return "now";
  const m = Math.floor(ms / 60000);
  const d = Math.floor(m / 1440);
  const h = Math.floor((m % 1440) / 60);
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m % 60}m`;
  return `${m}m`;
}

export const formatKickoff = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

export const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join("");

/** Display name from a lowercase league handle: "abdelhameed" -> "Abdelhameed", "3bassy" stays. */
export const displayName = (handle: string) => handle.charAt(0).toUpperCase() + handle.slice(1);
