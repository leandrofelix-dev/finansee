import { useEffect, useState } from "react";

import { resolveColorGradient } from "@/lib/color-gradient";
import { resolveBankBrandSlug, type BankBrandSlug } from "@/lib/bank-brand";
import { cn } from "@/lib/utils";

export function BankLogo({
  name,
  color,
  className,
  size = 40,
}: {
  name: string;
  color?: string | null;
  className?: string;
  size?: number;
}) {
  const slug = resolveBankBrandSlug(name);
  const [iconSvg, setIconSvg] = useState<string | null>(null);
  const initial = name.trim().slice(0, 1).toUpperCase() || "?";

  useEffect(() => {
    let cancelled = false;

    if (!slug) {
      setIconSvg(null);
      return;
    }

    void import("@/lib/bank-icons").then((module) => {
      if (!cancelled) {
        setIconSvg(module.getBankIconSvg(slug as BankBrandSlug));
      }
    });

    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (iconSvg) {
    return (
      <span
        aria-hidden
        className={cn(
          "inline-flex shrink-0 overflow-hidden rounded-[var(--finansee-radius-sm)] bg-muted [&_svg]:block [&_svg]:size-full",
          className
        )}
        dangerouslySetInnerHTML={{ __html: iconSvg }}
        style={{ width: size, height: size }}
      />
    );
  }

  return (
    <span
      aria-hidden
      className={cn(
        "grid shrink-0 place-items-center overflow-hidden rounded-[var(--finansee-radius-sm)] text-[13px] font-bold text-white",
        className
      )}
      style={{
        width: size,
        height: size,
        backgroundImage: resolveColorGradient(color),
      }}
    >
      {initial}
    </span>
  );
}
