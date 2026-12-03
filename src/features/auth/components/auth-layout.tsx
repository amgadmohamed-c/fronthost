import Link from "next/link";
import type { ReactNode } from "react";
import { HoomiesCrest } from "@/shared/ui";
import { KeeperMascot } from "./keeper-mascot";
import { KeeperProvider } from "./keeper-store";

function Logo({ className }: { className?: string }) {
  return (
    <Link href="/" className={className} aria-label="Hoomies Fantasy home">
      <HoomiesCrest className="size-9" />
      <span className="font-display text-lg font-bold tracking-[-0.02em]">Hoomies</span>
    </Link>
  );
}

/** Split screen: white form card left, the goalkeeper on a soft pitch panel right. Mobile: small keeper above the form. */
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <KeeperProvider>
      <div className="grid min-h-dvh grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <aside className="relative isolate flex h-56 items-end justify-center overflow-hidden bg-pitch sm:h-64 lg:order-last lg:h-auto lg:flex-col lg:items-center lg:justify-center">
          <svg aria-hidden viewBox="0 0 600 900" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 -z-10 h-full w-full">
            <g fill="none" stroke="var(--color-pitch-line)" strokeWidth="2">
              <rect x="40" y="40" width="520" height="820" rx="4" />
              <rect x="150" y="40" width="300" height="150" />
              <rect x="225" y="40" width="150" height="55" />
              <path d="M240 190 A75 75 0 0 0 360 190" />
              <line x1="40" y1="860" x2="560" y2="860" />
              <circle cx="300" cy="860" r="110" />
            </g>
          </svg>
          <Logo className="absolute top-4 left-4 flex items-center gap-2.5 lg:hidden" />
          <KeeperMascot className="aspect-[400/440] h-[92%] lg:h-auto lg:w-[min(440px,72%)]" />
          <div className="hidden px-12 pb-4 text-center lg:block">
            <p className="font-display text-[2rem] leading-[1.05] font-bold tracking-[-0.035em] text-balance">Deadline&apos;s Saturday. The keeper&apos;s ready.</p>
            <p className="mt-3 text-sm text-muted">6 managers · 12 gameweeks · 1 trophy</p>
          </div>
        </aside>
        <div className="flex flex-col px-4 py-6 sm:px-10">
          <Logo className="hidden w-fit items-center gap-2.5 lg:flex" />
          <main className="flex flex-1 items-start justify-center py-6 lg:items-center lg:py-10">
            <div className="panel w-full max-w-[440px] animate-rise p-6 sm:p-8">{children}</div>
          </main>
        </div>
      </div>
    </KeeperProvider>
  );
}
