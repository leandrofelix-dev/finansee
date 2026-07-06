import type { ElementType, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import styles from "@/components/organismos/dashboard/dashboard.module.css";

type DashboardSectionTitleProps = {
  as?: ElementType;
  children: ReactNode;
  className?: string;
  icon: LucideIcon;
  iconSize?: number;
};

export function DashboardSectionTitle({
  as: Tag = "div",
  children,
  className,
  icon: Icon,
  iconSize = 15,
}: DashboardSectionTitleProps) {
  return (
    <Tag className={cn(styles.sectionTitle, className)}>
      <Icon aria-hidden className={styles.sectionTitleIcon} size={iconSize} />
      {children}
    </Tag>
  );
}
