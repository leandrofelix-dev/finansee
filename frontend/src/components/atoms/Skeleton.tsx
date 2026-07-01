import { cn } from "@/lib/utils";

type SkeletonProps = {
  className?: string;
  style?: React.CSSProperties;
};

export function Skeleton({ className, style }: SkeletonProps) {
  return (
    <div
      aria-hidden
      className={cn(
        "animate-pulse rounded-[var(--finansee-radius-lg)] bg-[var(--finansee-surface-elevated)]",
        className
      )}
      style={style}
    />
  );
}
