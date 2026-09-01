import type { ReactNode } from "react";
import { Skeleton } from "@/components/atoms/Skeleton";
import { cn } from "@/lib/utils";

function PageHeaderSkeleton({
  className,
  withActions = true,
}: {
  className?: string;
  withActions?: boolean;
}) {
  return (
    <div
      className={cn(
        "grid min-w-0 gap-3 lg:grid-cols-[minmax(0,1.4fr)_auto] lg:items-start lg:gap-4",
        className
      )}
    >
      <div className="grid min-w-0 gap-2">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-8 w-48 max-w-full sm:h-9 sm:w-64" />
        <Skeleton className="hidden h-4 w-72 max-w-full sm:block" />
      </div>
      {withActions ? (
        <div className="flex items-center gap-2 lg:justify-self-end">
          <Skeleton className="size-10 rounded-[var(--finansee-radius-md,10px)]" />
          <Skeleton className="h-5 w-20 sm:w-28" />
          <Skeleton className="size-10 rounded-[var(--finansee-radius-md,10px)]" />
        </div>
      ) : null}
    </div>
  );
}

function PeriodNavigatorSkeleton() {
  return (
    <div className="mb-0 flex min-w-0 items-center justify-between gap-3 rounded-[var(--finansee-radius-lg)] border border-[var(--finansee-border)] bg-[var(--finansee-surface)] px-3 py-3 sm:px-4 sm:py-3">
      <div className="min-w-0 flex-1 grid gap-2">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="h-5 w-40 max-w-full sm:w-56" />
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <Skeleton className="hidden h-9 w-28 rounded-full sm:block" />
        <Skeleton className="size-9 rounded-[var(--finansee-radius-md,10px)]" />
        <Skeleton className="size-9 rounded-[var(--finansee-radius-md,10px)]" />
      </div>
    </div>
  );
}

function CardSkeleton({
  children,
  className,
  meta = true,
}: {
  children?: ReactNode;
  className?: string;
  meta?: boolean;
}) {
  return (
    <article
      className={cn(
        "min-w-0 overflow-hidden rounded-[var(--finansee-radius-lg)] bg-[var(--finansee-surface)]",
        "border border-transparent [html.light_&]:border-[var(--finansee-border)]",
        className
      )}
    >
      <div className="flex items-center justify-between gap-3 px-4 pt-4 sm:px-5 sm:pt-[18px]">
        <div className="grid min-w-0 flex-1 gap-2">
          <Skeleton className="h-5 w-36 max-w-full" />
          {meta ? <Skeleton className="h-3 w-28 max-w-full" /> : null}
        </div>
        <Skeleton className="hidden h-8 w-24 rounded-full sm:block" />
      </div>
      <div className="p-4 sm:px-5 sm:pb-5 sm:pt-4">{children}</div>
    </article>
  );
}

export function AppLoadingScreen() {
  return (
    <div className="app-loading-screen" role="status" aria-label="Carregando">
      <span aria-hidden className="app-splash__mark app-loading-screen__logo">
        <span className="app-splash__glyph">
          <span className="app-splash__arch" />
          <span className="app-splash__arch app-splash__arch--bottom" />
        </span>
      </span>
    </div>
  );
}

export function DashboardOverviewSkeleton() {
  return (
    <div className="grid min-w-0 gap-5" role="status" aria-label="Carregando dashboard">
      <PeriodNavigatorSkeleton />

      {/* topRow: hero | score | metrics — stacks at ≤1180px */}
      <section className="grid min-w-0 items-stretch gap-3 max-md:gap-2.5 xl:grid-cols-[minmax(240px,0.85fr)_minmax(240px,360px)_minmax(0,2.15fr)]">
        <div className="grid min-w-0 gap-3 max-md:order-2">
          <div className="grid min-h-[180px] gap-3 rounded-[var(--finansee-radius-lg)] bg-[var(--finansee-surface)] p-4 sm:min-h-[220px] max-md:min-h-0 max-md:gap-2 max-md:p-3">
            <div className="flex items-center justify-between gap-2">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="size-8 rounded-full sm:hidden" />
            </div>
            <Skeleton className="h-9 w-44 max-w-full sm:h-11 sm:w-52 max-md:h-6 max-md:w-32" />
            <Skeleton className="mt-2 h-2 w-full rounded-full max-md:mt-1" />
            <Skeleton className="hidden h-3 w-48 max-w-full sm:block" />
            <Skeleton className="mt-auto hidden h-9 w-full rounded-full sm:block" />
          </div>
          <div className="hidden gap-2 overflow-hidden sm:flex">
            <Skeleton className="h-8 w-24 rounded-full" />
            <Skeleton className="h-8 w-28 rounded-full" />
          </div>
        </div>

        <div className="hidden min-h-[220px] place-content-center gap-3 rounded-[var(--finansee-radius-lg)] border border-[var(--finansee-border)] bg-[var(--finansee-surface)] p-4 md:grid sm:min-h-[280px]">
          <Skeleton className="mx-auto h-4 w-40" />
          <Skeleton className="mx-auto aspect-[200/156] w-full max-w-[180px] rounded-full" />
          <Skeleton className="mx-auto h-5 w-24" />
          <Skeleton className="mx-auto h-3 w-28" />
        </div>

        <div className="grid min-w-0 gap-2 max-md:order-1">
          <Skeleton className="h-12 w-full rounded-[var(--finansee-radius-lg)] md:hidden" />
          <Skeleton className="h-12 w-full rounded-[var(--finansee-radius-lg)] md:hidden" />
          <Skeleton className="h-20 w-full rounded-[var(--finansee-radius-lg)] md:hidden" />
          <Skeleton className="hidden min-h-[100px] rounded-[var(--finansee-radius-lg)] md:block" />
          <Skeleton className="hidden min-h-[100px] rounded-[var(--finansee-radius-lg)] md:block" />
          <Skeleton className="hidden min-h-[120px] rounded-[var(--finansee-radius-lg)] md:col-span-2 md:block" />
        </div>

        <div className="grid min-w-0 gap-2.5 max-md:order-1 md:hidden">
          <Skeleton className="h-3.5 w-36" />
          <div className="grid gap-3 rounded-[var(--finansee-radius-lg)] bg-[var(--finansee-surface)] p-4">
            <div className="flex items-center justify-between gap-3">
              <Skeleton className="h-8 w-12" />
              <Skeleton className="h-4 w-24" />
            </div>
            <Skeleton className="h-3 w-full rounded-full" />
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-8 w-full rounded-md" />
            ))}
          </div>
        </div>
      </section>

      <div className="hidden min-w-0 gap-4 md:grid">
        <CardSkeleton>
          <Skeleton className="h-[200px] w-full sm:h-[260px]" />
        </CardSkeleton>

        <section className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(280px,0.9fr)]">
          <CardSkeleton>
            <Skeleton className="h-[200px] w-full sm:h-[240px]" />
          </CardSkeleton>
          <CardSkeleton>
            <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
              <Skeleton className="size-[160px] shrink-0 rounded-full sm:size-[180px]" />
              <div className="grid w-full flex-1 gap-2">
                {Array.from({ length: 4 }).map((_, index) => (
                  <Skeleton key={index} className="h-5 w-full" />
                ))}
              </div>
            </div>
          </CardSkeleton>
        </section>

        <CardSkeleton>
          <div className="grid gap-2">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="h-11 w-full rounded-md" />
            ))}
          </div>
        </CardSkeleton>
      </div>
    </div>
  );
}

export function ChartsOverviewSkeleton() {
  return (
    <div className="grid min-w-0 gap-5" role="status" aria-label="Carregando gráficos">
      <PeriodNavigatorSkeleton />
      <CardSkeleton>
        <Skeleton className="h-[200px] w-full sm:h-[260px]" />
      </CardSkeleton>
      <CardSkeleton>
        <Skeleton className="h-[200px] w-full sm:h-[240px]" />
      </CardSkeleton>
      <section className="grid min-w-0 gap-4">
        <CardSkeleton>
          <Skeleton className="h-[200px] w-full sm:h-[240px]" />
        </CardSkeleton>
        <CardSkeleton>
          <div className="flex flex-col items-center gap-4">
            <Skeleton className="size-[160px] shrink-0 rounded-full" />
            <div className="grid w-full flex-1 gap-2">
              {Array.from({ length: 4 }).map((_, index) => (
                <Skeleton key={index} className="h-5 w-full" />
              ))}
            </div>
          </div>
        </CardSkeleton>
      </section>
    </div>
  );
}

export function CrudPageSkeleton({
  withPeriodNavigator = false,
  variant = "table",
}: {
  withPeriodNavigator?: boolean;
  variant?: "table" | "invoice-grid";
} = {}) {
  return (
    <div className="grid min-w-0 gap-5" role="status" aria-label="Carregando lista">
      {withPeriodNavigator ? <PeriodNavigatorSkeleton /> : null}
      <div className="overflow-hidden rounded-[var(--finansee-radius-lg)] border border-[var(--finansee-border)] bg-[var(--finansee-surface)]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--finansee-border)] px-4 py-4 sm:px-5">
        <div className="grid min-w-0 flex-1 gap-2">
          <Skeleton className="h-5 w-36 max-w-full" />
          {variant === "table" ? <Skeleton className="h-4 w-56 max-w-full" /> : null}
        </div>
      </div>

      <div className="grid gap-3 border-b border-[var(--finansee-border)] px-4 py-3 sm:px-5 lg:grid-cols-[minmax(0,1fr)_auto]">
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full sm:max-w-[10rem]" />
        </div>
        <Skeleton className="h-10 w-24 justify-self-start rounded-full lg:justify-self-end" />
      </div>

      {variant === "invoice-grid" ? (
        <div className="grid gap-4 px-4 py-5 sm:px-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Skeleton className="size-8 rounded-full" />
              <div className="grid gap-2">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-3 w-36" />
              </div>
              <Skeleton className="size-8 rounded-full" />
            </div>
            <Skeleton className="size-8 rounded-full" />
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                className="grid gap-5 rounded-[var(--finansee-radius-lg)] border border-border p-4"
                key={index}
              >
                <div className="flex items-center gap-3">
                  <Skeleton className="size-10 rounded-[var(--finansee-radius-sm)]" />
                  <div className="grid min-w-0 flex-1 gap-2">
                    <Skeleton className="h-4 w-28 max-w-full" />
                    <Skeleton className="h-3 w-20" />
                  </div>
                  <Skeleton className="size-8 rounded-full" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="grid gap-2">
                    <Skeleton className="h-3 w-16" />
                    <Skeleton className="h-4 w-24" />
                  </div>
                  <div className="grid justify-items-end gap-2">
                    <Skeleton className="h-3 w-12" />
                    <Skeleton className="h-7 w-28" />
                  </div>
                </div>
                <div className="grid gap-2">
                  <div className="flex justify-between gap-2">
                    <Skeleton className="h-3 w-16" />
                    <Skeleton className="h-3 w-8" />
                  </div>
                  <Skeleton className="h-1 w-full rounded-full" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <>
          <div className="hidden gap-2 border-b border-[var(--finansee-border)] px-5 py-3 md:grid md:grid-cols-[1.2fr_0.8fr_0.7fr_0.6fr]">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-4 w-20" />
            ))}
          </div>

          <div className="grid gap-2 px-4 py-4 sm:px-5">
            {Array.from({ length: 7 }).map((_, index) => (
              <Skeleton key={index} className="h-14 w-full rounded-md sm:h-12" />
            ))}
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-[var(--finansee-border)] px-4 py-3 sm:px-5">
            <Skeleton className="h-4 w-28" />
            <div className="flex gap-2">
              <Skeleton className="size-9 rounded-[var(--finansee-radius-md,10px)]" />
              <Skeleton className="size-9 rounded-[var(--finansee-radius-md,10px)]" />
            </div>
          </div>
        </>
      )}
      </div>
    </div>
  );
}

export function CalendarPageSkeleton() {
  return (
    <div className="flex min-h-[calc(100dvh-5.5rem)] flex-col gap-4 sm:gap-5" role="status" aria-label="Carregando calendário">
      {/* Desktop header */}
      <div className="hidden sm:block">
        <PageHeaderSkeleton />
      </div>

      {/* Mobile: month nav + filter icon */}
      <div className="flex items-center justify-between gap-2 sm:hidden">
        <div className="inline-flex items-center gap-2">
          <Skeleton className="size-10 rounded-[var(--finansee-radius-md,10px)]" />
          <Skeleton className="h-5 w-20" />
          <Skeleton className="size-10 rounded-[var(--finansee-radius-md,10px)]" />
        </div>
        <Skeleton className="size-10 rounded-[var(--finansee-radius-md,10px)]" />
      </div>

      {/* Desktop filter chips */}
      <div className="hidden gap-2 sm:flex sm:flex-wrap">
        <Skeleton className="h-3 w-16 self-center" />
        {Array.from({ length: 5 }).map((_, index) => (
          <Skeleton key={index} className="h-8 w-28 rounded-full" />
        ))}
      </div>

      <section className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[var(--finansee-radius-lg)] border border-[var(--finansee-border)] bg-[var(--finansee-surface)] p-2 sm:p-4">
        <div className="mb-2 grid grid-cols-7 gap-1 sm:mb-3 sm:gap-2">
          {Array.from({ length: 7 }).map((_, index) => (
            <Skeleton key={index} className="mx-auto h-3 w-6 sm:h-4 sm:w-8" />
          ))}
        </div>
        <div className="grid min-h-0 flex-1 grid-cols-7 grid-rows-5 gap-1 sm:gap-2">
          {Array.from({ length: 35 }).map((_, index) => (
            <Skeleton
              key={index}
              className="min-h-[3.25rem] rounded-[var(--finansee-radius-sm)] sm:min-h-[7rem]"
            />
          ))}
        </div>
      </section>
    </div>
  );
}

export function TimelinePageSkeleton() {
  return (
    <div className="grid min-w-0 gap-4 sm:gap-5" role="status" aria-label="Carregando timeline">
      <PageHeaderSkeleton className="hidden md:grid" />

      <div className="flex items-center justify-between gap-2 md:hidden">
        <div className="inline-flex items-center gap-2">
          <Skeleton className="size-10 rounded-[var(--finansee-radius-md,10px)]" />
          <Skeleton className="h-5 w-16" />
          <Skeleton className="size-10 rounded-[var(--finansee-radius-md,10px)]" />
        </div>
        <Skeleton className="h-10 w-20 rounded-[var(--finansee-radius-md,10px)]" />
      </div>

      {/* Mobile summary toggle */}
      <div className="flex items-center justify-between gap-3 rounded-[var(--finansee-radius-lg)] border border-[var(--finansee-border)] bg-[var(--finansee-surface)] px-3 py-3 md:hidden">
        <div className="flex items-center gap-2">
          <Skeleton className="size-4 rounded-sm" />
          <Skeleton className="h-4 w-28" />
        </div>
        <Skeleton className="h-4 w-32 max-w-[40%]" />
      </div>

      {/* Desktop metrics */}
      <div className="hidden gap-3 md:grid md:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <div
            key={index}
            className="grid gap-2 rounded-[var(--finansee-radius-lg)] border border-[var(--finansee-border)] bg-[var(--finansee-surface)] p-4"
          >
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-8 w-24" />
            <Skeleton className="h-3 w-36" />
          </div>
        ))}
      </div>

      <section className="overflow-hidden rounded-[var(--finansee-radius-lg)] border border-[var(--finansee-border)] bg-[var(--finansee-surface)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--finansee-border)] px-4 py-4">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-8 w-36 rounded-full" />
        </div>
        <div className="grid gap-3 border-b border-[var(--finansee-border)] px-4 py-4 md:grid-cols-[1fr_auto_auto_auto]">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full md:w-32" />
          <Skeleton className="h-10 w-full md:w-32" />
          <Skeleton className="h-10 w-20 rounded-full" />
        </div>
        <div className="space-y-3 overflow-x-auto p-4">
          <Skeleton className="mb-2 h-8 min-w-[520px] w-full" />
          {Array.from({ length: 6 }).map((_, index) => (
            <div className="grid min-w-[520px] grid-cols-[minmax(120px,180px)_1fr] items-center gap-3" key={index}>
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-10" style={{ width: `${36 + ((index * 11) % 50)}%` }} />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export function ProfilePageSkeleton() {
  return (
    <div className="mx-auto grid w-full max-w-5xl gap-10" role="status" aria-label="Carregando perfil">
      <PageHeaderSkeleton withActions={false} />

      <div className="rounded-[var(--finansee-radius-lg)] bg-[var(--finansee-surface)] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 flex-wrap items-center gap-4">
            <Skeleton className="size-[72px] shrink-0 rounded-full sm:size-[88px]" />
            <div className="grid min-w-0 gap-2">
              <Skeleton className="h-6 w-40 max-w-full" />
              <Skeleton className="h-4 w-52 max-w-full" />
            </div>
          </div>
          <Skeleton className="h-10 w-28 rounded-full" />
        </div>
      </div>

      <ProfilePreferencesSkeleton
        leftColumnExtra={
          <div className="rounded-[var(--finansee-radius-lg)] border border-[var(--finansee-border)] bg-[var(--finansee-surface)]">
            <div className="flex items-center gap-3 border-b border-[var(--finansee-border)] px-4 py-3.5">
              <Skeleton className="size-8 rounded-full" />
              <Skeleton className="h-5 w-28" />
            </div>
            <div className="p-4">
              <div className="flex flex-wrap gap-2">
                {Array.from({ length: 3 }).map((_, index) => (
                  <Skeleton key={index} className="h-10 w-28 rounded-full" />
                ))}
              </div>
            </div>
          </div>
        }
      />
    </div>
  );
}

export function ProfilePreferencesSkeleton({
  leftColumnExtra,
}: {
  leftColumnExtra?: ReactNode;
} = {}) {
  return (
    <div className="grid gap-4" role="status" aria-label="Carregando preferências">
      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
        <div className="grid gap-4">
          <div className="grid gap-4 rounded-[var(--finansee-radius-lg)] border border-[var(--finansee-border)] bg-[var(--finansee-surface)] p-[18px]">
            <div className="flex items-start gap-3">
              <Skeleton className="size-10 shrink-0 rounded-full" />
              <div className="grid min-w-0 flex-1 gap-2">
                <Skeleton className="h-5 w-40 max-w-full" />
                <Skeleton className="h-4 w-52 max-w-full" />
              </div>
            </div>
            <Skeleton className="h-11 w-full rounded-[var(--finansee-radius)]" />
          </div>
          <div className="grid gap-4 rounded-[var(--finansee-radius-lg)] border border-[var(--finansee-border)] bg-[var(--finansee-surface)] p-[18px]">
            <div className="flex items-start gap-3">
              <Skeleton className="size-10 shrink-0 rounded-full" />
              <div className="grid min-w-0 flex-1 gap-2">
                <Skeleton className="h-5 w-40 max-w-full" />
                <Skeleton className="h-4 w-52 max-w-full" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-x-6 gap-y-4 max-[720px]:grid-cols-1">
              <Skeleton className="h-16 w-full rounded-[var(--finansee-radius)]" />
              <Skeleton className="h-16 w-full rounded-[var(--finansee-radius)]" />
              <Skeleton className="h-16 w-full rounded-[var(--finansee-radius)]" />
              <Skeleton className="h-16 w-full rounded-[var(--finansee-radius)]" />
              <Skeleton className="h-16 w-full rounded-[var(--finansee-radius)]" />
            </div>
            <Skeleton className="h-14 w-full rounded-[var(--finansee-radius-md)]" />
          </div>
          {leftColumnExtra}
        </div>

        <div className="grid gap-4">
          <div className="grid gap-4 rounded-[var(--finansee-radius-lg)] border border-[var(--finansee-border)] bg-[var(--finansee-surface)] p-[18px]">
            <div className="flex items-start gap-3">
              <Skeleton className="size-10 shrink-0 rounded-full" />
              <div className="grid min-w-0 flex-1 gap-2">
                <Skeleton className="h-5 w-40 max-w-full" />
                <Skeleton className="h-4 w-52 max-w-full" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <Skeleton className="h-[88px] rounded-[var(--finansee-radius-md)]" />
              <Skeleton className="h-[88px] rounded-[var(--finansee-radius-md)]" />
            </div>
            <Skeleton className="h-[72px] w-full rounded-[var(--finansee-radius-md)]" />
            <Skeleton className="h-14 w-full rounded-[var(--finansee-radius-md)]" />
          </div>
          <div className="grid gap-4 rounded-[var(--finansee-radius-lg)] border border-[var(--finansee-border)] bg-[var(--finansee-surface)] p-[18px]">
            <div className="flex items-start gap-3">
              <Skeleton className="size-10 shrink-0 rounded-full" />
              <div className="grid min-w-0 flex-1 gap-2">
                <Skeleton className="h-5 w-40 max-w-full" />
                <Skeleton className="h-4 w-52 max-w-full" />
              </div>
            </div>
            <div className="flex gap-2 overflow-hidden">
              {Array.from({ length: 8 }).map((_, dayIndex) => (
                <div key={dayIndex} className="grid shrink-0 justify-items-center gap-1.5">
                  <Skeleton className="h-3 w-4" />
                  <Skeleton className="size-9 rounded-full" />
                </div>
              ))}
            </div>
            <Skeleton className="h-10 w-full rounded-full" />
          </div>
        </div>
      </div>
      <Skeleton className="h-10 w-44 justify-self-end rounded-full" />
    </div>
  );
}

export function PatrimonyPageSkeleton() {
  return (
    <div className="grid min-w-0 gap-5" role="status" aria-label="Carregando patrimônio">
      <PageHeaderSkeleton withActions={false} />

      <div className="grid min-w-0 gap-4">
        <div className="grid min-h-[180px] gap-3 rounded-[var(--finansee-radius-lg)] bg-[var(--finansee-surface)] p-4 sm:min-h-[200px]">
          <div className="flex items-center justify-between gap-2">
            <Skeleton className="h-4 w-44" />
            <Skeleton className="size-8 rounded-full sm:hidden" />
          </div>
          <Skeleton className="h-9 w-48 max-w-full sm:h-11" />
          <Skeleton className="h-2 w-full rounded-full" />
          <Skeleton className="hidden h-3 w-52 max-w-full sm:block" />
          <div className="mt-auto hidden gap-2 sm:flex">
            <Skeleton className="h-9 flex-1 rounded-full" />
            <Skeleton className="h-9 flex-1 rounded-full" />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-3 w-16 self-center" />
          <Skeleton className="h-8 w-24 rounded-full" />
          <Skeleton className="h-8 w-28 rounded-full" />
        </div>
      </div>

      <Skeleton className="min-h-[200px] rounded-[var(--finansee-radius-lg)]" />

      <CardSkeleton>
        <Skeleton className="h-[200px] w-full sm:h-[260px]" />
      </CardSkeleton>

      <CrudPageSkeleton />
    </div>
  );
}

export function CoastFirePageSkeleton() {
  return (
    <div className="grid min-w-0 gap-5" role="status" aria-label="Carregando Coast FIRE">
      <PageHeaderSkeleton withActions={false} />
      <Skeleton className="min-h-[220px] rounded-[var(--finansee-radius-lg)]" />
      <div className="grid gap-3 sm:grid-cols-3">
        <Skeleton className="min-h-[96px] rounded-[var(--finansee-radius-lg)]" />
        <Skeleton className="min-h-[96px] rounded-[var(--finansee-radius-lg)]" />
        <Skeleton className="min-h-[96px] rounded-[var(--finansee-radius-lg)]" />
      </div>
      <CardSkeleton>
        <Skeleton className="h-[200px] w-full sm:h-[260px]" />
      </CardSkeleton>
    </div>
  );
}
