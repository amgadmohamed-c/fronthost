import { LoadingRegion, Skeleton } from "@/shared/ui";

/** Page-level Suspense for league routes: pages await params, so navigations stay instant. */
export default function LeagueLoading() {
  return (
    <LoadingRegion label="Loading" className="space-y-4">
      <Skeleton className="h-10 w-72 max-w-full" />
      <Skeleton className="h-72 w-full rounded-panel" />
    </LoadingRegion>
  );
}
