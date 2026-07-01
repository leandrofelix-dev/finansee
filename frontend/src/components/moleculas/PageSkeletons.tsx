import { Skeleton } from "@/components/atoms/Skeleton";

export function AppLoadingScreen() {
  return (
    <div className="app-loading-screen" role="status" aria-label="Carregando">
      <img alt="" aria-hidden className="app-loading-screen__logo" height={64} src="/iso.png" width={64} />
    </div>
  );
}

export function DashboardOverviewSkeleton() {
  return (
    <div className="grid gap-4">
      <Skeleton className="min-h-[220px] w-full rounded-[var(--finansee-radius-xl)]" />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="min-h-[108px]" />
        ))}
      </div>
      <Skeleton className="min-h-[280px] w-full" />
      <div className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="min-h-[320px]" />
        <Skeleton className="min-h-[320px]" />
      </div>
    </div>
  );
}

export function CrudPageSkeleton() {
  return (
    <div className="overflow-hidden rounded-[8px] border border-border bg-card">
      <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
        <div className="grid flex-1 gap-2">
          <Skeleton className="h-5 w-36" />
          <Skeleton className="h-4 w-56 max-w-full" />
        </div>
        <Skeleton className="h-9 w-24 rounded-full" />
      </div>
      <div className="grid gap-3 border-b border-border px-5 py-4 md:grid-cols-[1fr_auto_auto]">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-24 rounded-full" />
        <Skeleton className="h-10 w-24 rounded-full" />
      </div>
      <div className="grid gap-2 px-5 py-4">
        {Array.from({ length: 6 }).map((_, index) => (
          <Skeleton key={index} className="h-12 w-full rounded-md" />
        ))}
      </div>
    </div>
  );
}

export function CalendarPageSkeleton() {
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-10 w-40 rounded-full" />
      </div>
      <div className="flex flex-wrap gap-2">
        {Array.from({ length: 5 }).map((_, index) => (
          <Skeleton key={index} className="h-9 w-24 rounded-full" />
        ))}
      </div>
      <div className="overflow-hidden rounded-[var(--finansee-radius-lg)] border border-border bg-card p-4">
        <div className="mb-3 grid grid-cols-7 gap-2">
          {Array.from({ length: 7 }).map((_, index) => (
            <Skeleton key={index} className="mx-auto h-4 w-8" />
          ))}
        </div>
        <div className="grid grid-cols-7 gap-2">
          {Array.from({ length: 35 }).map((_, index) => (
            <Skeleton key={index} className="aspect-square min-h-[72px] rounded-lg" />
          ))}
        </div>
      </div>
    </div>
  );
}

export function TimelinePageSkeleton() {
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-10 w-32 rounded-full" />
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <Skeleton key={index} className="min-h-[96px]" />
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-10 w-28 rounded-full" />
        ))}
      </div>
      <div className="overflow-hidden rounded-[var(--finansee-radius-lg)] border border-border bg-card p-4">
        <Skeleton className="mb-4 h-10 w-full" />
        {Array.from({ length: 5 }).map((_, index) => (
          <div className="mb-3 grid grid-cols-[140px_1fr] items-center gap-3" key={index}>
            <Skeleton className="h-12" />
            <Skeleton className="h-10" style={{ width: `${40 + index * 12}%` }} />
          </div>
        ))}
      </div>
    </div>
  );
}

export function ProjectionPageSkeleton() {
  return (
    <div className="grid gap-4">
      <div className="grid gap-2">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-8 w-72 max-w-full" />
        <Skeleton className="h-4 w-full max-w-xl" />
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <Skeleton key={index} className="min-h-[88px]" />
        ))}
      </div>
      <Skeleton className="min-h-[280px] w-full" />
      <div className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="min-h-[240px]" />
        <Skeleton className="min-h-[240px]" />
      </div>
    </div>
  );
}

export function ProfilePageSkeleton() {
  return (
    <div className="mx-auto grid w-full max-w-5xl gap-6">
      <div className="grid gap-2">
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-4 w-64 max-w-full" />
      </div>
      <Skeleton className="min-h-[220px] w-full rounded-[var(--finansee-radius-xl)]" />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="min-h-[108px]" />
        ))}
      </div>
    </div>
  );
}

export function PatrimonyPageSkeleton() {
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="grid gap-2">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-8 w-56 max-w-full" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </div>
        <Skeleton className="h-10 w-40 rounded-full" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Skeleton className="min-h-[108px]" />
        <Skeleton className="min-h-[108px]" />
      </div>
      <CrudPageSkeleton />
    </div>
  );
}
