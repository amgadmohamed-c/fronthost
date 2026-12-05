import { cn } from "@/shared/lib/cn";
import { LoadingRegion, Skeleton } from "@/shared/ui";

const HEIGHTS = ["h-28 sm:mt-6 sm:h-[300px] lg:mt-11 lg:h-[330px]", "h-28 sm:h-[300px] lg:h-[352px]", "h-28 sm:mt-6 sm:h-[300px] lg:mt-0 lg:h-[352px]", "h-28 sm:h-[300px] lg:mt-11 lg:h-[330px]"];

/** Four slanted placeholder posters (step 1 loading). */
export function PosterSkeletons() {
  return (
    <LoadingRegion label="Loading positions" className="poster-row">
      {HEIGHTS.map((h, i) => (
        <div key={i} className={cn("poster", h)}>
          <Skeleton className="poster-shape h-full rounded-none" />
        </div>
      ))}
    </LoadingRegion>
  );
}

/** Step 1 loading: the squad board's lines and the browse strip. */
export function BoardSkeleton() {
  return (
    <LoadingRegion label="Loading your squad" className="space-y-5">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="grid gap-3 sm:grid-cols-[4.5rem_minmax(0,1fr)]">
          <Skeleton className="h-8 w-16" />
          <div className="grid grid-cols-[repeat(auto-fill,minmax(10.5rem,1fr))] gap-2">
            <Skeleton className="h-24 rounded-none" />
            <Skeleton className="h-24 rounded-none" />
          </div>
        </div>
      ))}
    </LoadingRegion>
  );
}

/** Step 2 loading: name, arena disc, dossier lines. Render inside `.night-stage`. */
export function RosterSkeleton() {
  return (
    <LoadingRegion label="Loading players" className="grid grid-cols-1 gap-6 p-4 sm:p-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <div className="flex flex-col gap-5">
        <Skeleton className="h-14 w-3/4 rounded-none" />
        <Skeleton className="mx-auto aspect-square w-full max-w-[460px] rounded-full" />
      </div>
      <div className="space-y-4">
        <Skeleton className="h-12 w-full rounded-none" />
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-16 w-full rounded-none" />
        {[0, 1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-6 w-full" />
        ))}
        <Skeleton className="h-13 w-full rounded-control" />
      </div>
    </LoadingRegion>
  );
}

/** Route-level loading for /market (night surface, matches step 1). */
export function MarketSkeleton() {
  return (
    <div className="night-stage px-4 pt-5 pb-7 sm:px-6 lg:px-8 lg:pt-7">
      <div className="flex flex-col gap-4 lg:flex-row lg:justify-between">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-14 w-full lg:w-96" />
      </div>
      <div className="mt-8">
        <BoardSkeleton />
      </div>
    </div>
  );
}