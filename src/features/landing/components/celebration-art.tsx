import Image from "next/image";
import { cn } from "@/shared/lib/cn";
import type { Celebration } from "./celebrations";

/**
 * A celebration photo, cover-cropped around its `focus`. Fills its positioned parent.
 * `alt` empty = decorative (the caller labels the frame).
 */
export function CelebrationImage({ shot, sizes, preload, alt = "", className }: { shot: Celebration; sizes: string; preload?: boolean; alt?: string; className?: string }) {
  return <Image src={shot.src} alt={alt} fill sizes={sizes} preload={preload} className={cn("object-cover", className)} style={{ objectPosition: shot.focus }} />;
}
