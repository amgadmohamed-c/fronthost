import { Skeleton } from "@/shared/ui";

/** Static shell shown while the route's params resolve (Suspense fallback). Mirrors the dial layout. */
export function ShellFallback() {
  return (
    <div className="min-h-dvh lg:pl-[288px]" aria-busy="true">
      <div className="fixed inset-y-0 left-0 hidden w-[288px] overflow-hidden border-r border-line bg-bg lg:block">
        <div className="absolute top-1/2 left-[-344px] size-[600px] -translate-y-1/2 rounded-full border-2 border-line bg-elevated" />
      </div>
      <div className="h-14 border-b border-line lg:h-16" />
      <div className="space-y-4 px-4 pt-8 sm:px-6 lg:px-10">
        <Skeleton className="h-10 w-72 max-w-full" />
        <Skeleton className="h-64 w-full rounded-panel" />
      </div>
      <div className="fixed inset-x-0 bottom-0 h-[104px] overflow-hidden lg:hidden">
        <div className="absolute top-[2px] left-1/2 size-[440px] -translate-x-1/2 rounded-full border-2 border-line bg-elevated" />
      </div>
    </div>
  );
}
