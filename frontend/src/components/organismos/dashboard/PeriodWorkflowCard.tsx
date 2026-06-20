import { CheckCircle2, Circle } from "lucide-react";
import { formatCurrency } from "@/components/moleculas/TableColumns";
import styles from "./dashboard.module.css";

export type WorkflowStep = {
  id: string;
  label: string;
  done: boolean;
  hint?: string;
  amount?: number;
};

type PeriodWorkflowProps = {
  periodLabel?: string;
  steps: WorkflowStep[];
  availableForMisc?: number;
  miscDailyAllowance?: number;
};

export function PeriodWorkflowCard({
  periodLabel,
  steps,
  availableForMisc,
  miscDailyAllowance,
}: PeriodWorkflowProps) {
  return (
    <article className={styles.card}>
      <div className={styles.cardHeader}>
        <div>
          <h2 className={styles.cardTitle}>Seu fluxo do período</h2>
          {periodLabel ? <span className={styles.cardMeta}>Período: {periodLabel}</span> : null}
        </div>
        {availableForMisc !== undefined ? (
          <div className={styles.workflowAvailable}>
            <span className={styles.workflowAvailableLabel}>Disponível avulsos</span>
            <strong>{formatCurrency(availableForMisc)}</strong>
            {miscDailyAllowance !== undefined ? (
              <span className={styles.workflowAvailableHint}>
                ~{formatCurrency(miscDailyAllowance)}/dia
              </span>
            ) : null}
          </div>
        ) : null}
      </div>
      <div className={styles.cardBody}>
        <ol className={styles.workflowList}>
          {steps.map((step) => (
            <li className={styles.workflowItem} key={step.id}>
              {step.done ? (
                <CheckCircle2 className={styles.workflowIconDone} size={18} />
              ) : (
                <Circle className={styles.workflowIconPending} size={18} />
              )}
              <div className={styles.workflowContent}>
                <strong>{step.label}</strong>
                {step.hint ? <span>{step.hint}</span> : null}
              </div>
              {step.amount !== undefined ? (
                <span className={styles.workflowAmount}>{formatCurrency(step.amount)}</span>
              ) : null}
            </li>
          ))}
        </ol>
      </div>
    </article>
  );
}
