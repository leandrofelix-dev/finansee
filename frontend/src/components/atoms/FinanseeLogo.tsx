import { useTheme } from "@/hooks/useTheme";
import { useAccentColor } from "@/hooks/useAccentColor";
import { renderBrandIconSvgDataUrl } from "@/lib/brand-icon";
import { cn } from "@/lib/utils";

type FinanseeLogoProps = {
  size?: "sm" | "md" | "lg" | "xl";
  showWordmark?: boolean;
  className?: string;
};

const fullHeights = {
  sm: "h-7",
  md: "h-9",
  lg: "h-12",
  xl: "h-16",
} as const;

const iconSizes = {
  sm: 28,
  md: 36,
  lg: 44,
  xl: 52,
} as const;

export function FinanseeLogo({ size = "md", showWordmark = true, className }: FinanseeLogoProps) {
  const { theme } = useTheme();
  const { accentColor } = useAccentColor();
  const markSrc = renderBrandIconSvgDataUrl(accentColor);

  if (!showWordmark) {
    const icon = iconSizes[size];

    return (
      <div className={cn("shrink-0", className)}>
        <img
          alt="finansee"
          className="block object-contain"
          height={icon}
          src={markSrc}
          width={icon}
        />
      </div>
    );
  }

  const fullLogoSrc = theme === "dark" ? "/logo2.png" : "/logo1.png";

  return (
    <div className={cn("shrink-0", className)}>
      <img
        alt="finansee"
        className={cn("block w-auto max-w-full object-contain object-left", fullHeights[size])}
        key={fullLogoSrc}
        src={fullLogoSrc}
      />
    </div>
  );
}
