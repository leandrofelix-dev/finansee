import type { CSSProperties } from "react";
import { useAccentColor } from "@/hooks/useAccentColor";
import { brandIconColors } from "@/lib/brand-icon";
import { cn } from "@/lib/utils";
import styles from "./FinanseeLogo.module.css";

type FinanseeLogoProps = {
  size?: "sm" | "md" | "lg" | "xl";
  showWordmark?: boolean;
  className?: string;
};

const iconSizes = {
  sm: 28,
  md: 36,
  lg: 44,
  xl: 52,
} as const;

const wordmarkClass = {
  sm: "text-[1.05rem]",
  md: "text-[1.35rem]",
  lg: "text-[1.85rem]",
  xl: "text-[2.4rem]",
} as const;

function BrandArches({ bottom, top }: { bottom: string; top: string }) {
  return (
    <span aria-hidden className={styles.glyph}>
      <span className={styles.arch} style={{ "--finansee-logo-arch": top } as CSSProperties} />
      <span className={styles.arch} style={{ "--finansee-logo-arch": bottom } as CSSProperties} />
    </span>
  );
}

export function FinanseeLogo({ size = "md", showWordmark = true, className }: FinanseeLogoProps) {
  const { accentColor } = useAccentColor();
  const colors = brandIconColors(accentColor);

  if (!showWordmark) {
    const icon = iconSizes[size];

    return (
      <div
        aria-label="finansee"
        className={cn(styles.icon, className)}
        role="img"
        style={{ width: icon, height: icon }}
      >
        <BrandArches bottom={colors.bottom} top={colors.top} />
      </div>
    );
  }

  return (
    <div
      aria-label="finansee"
      className={cn(styles.logo, wordmarkClass[size], className)}
      role="img"
    >
      <BrandArches bottom={colors.bottom} top={colors.top} />
      <span className={styles.wordmark}>FINANSEE</span>
    </div>
  );
}
