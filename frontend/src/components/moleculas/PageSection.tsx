import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { DashboardSectionTitle } from "@/components/moleculas/DashboardSectionTitle";
import styles from "@/components/organismos/dashboard/dashboard.module.css";

export function PageSection({
  children,
  icon,
  title,
}: {
  children: ReactNode;
  icon: LucideIcon;
  title: string;
}) {
  return (
    <section className={styles.pageSection}>
      <DashboardSectionTitle as="h2" className={styles.pageSectionHeader} icon={icon} iconSize={13}>
        {title}
      </DashboardSectionTitle>
      {children}
    </section>
  );
}
