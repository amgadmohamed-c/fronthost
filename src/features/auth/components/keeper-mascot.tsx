"use client";

import dynamic from "next/dynamic";
import { useCallback, useState } from "react";
import { useReducedMotion } from "@/shared/motion";
import { KeeperFallback } from "./keeper-fallback";

// Rive runtime + .riv only load on the auth routes, after hydration.
const KeeperRive = dynamic(() => import("./keeper-rive"), { ssr: false, loading: () => <KeeperFallback /> });

/** Interactive goalkeeper. Static SVG for reduced motion or when Rive cannot load. */
export function KeeperMascot({ className }: { className?: string }) {
  const reduced = useReducedMotion();
  const [failed, setFailed] = useState(false);
  const onError = useCallback(() => setFailed(true), []);
  return (
    <div className={className} data-keeper={reduced || failed ? "static" : "rive"}>
      {reduced || failed ? <KeeperFallback /> : <KeeperRive onError={onError} />}
    </div>
  );
}
