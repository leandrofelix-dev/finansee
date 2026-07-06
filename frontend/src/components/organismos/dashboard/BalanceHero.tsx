import { useNavigate } from "react-router-dom";
import { PiggyBank, Settings2 } from "lucide-react";
import { Button } from "@/components/atoms/Button";
import { formatCurrency } from "@/lib/format";
import styles from "./dashboard.module.css";

type BalanceHeroProps = {
  reserveAmount: number;
  otherInvestmentsAmount?: number;
};

export function BalanceHero({ reserveAmount, otherInvestmentsAmount = 0 }: BalanceHeroProps) {
  const navigate = useNavigate();

  const reserveHint =
    otherInvestmentsAmount > 0
      ? `Outros investimentos: ${formatCurrency(otherInvestmentsAmount)}`
      : "Seu patrimônio seguro é o seu futuro!";

  return (
    <article className={styles.balanceHero}>
      <div>
        <div className={styles.balanceLabel}>
          <PiggyBank aria-hidden className={styles.balanceLabelIcon} size={14} />
          Reserva de emergência
        </div>
        <div className={styles.balanceValue}>{formatCurrency(reserveAmount)}</div>
        <div className={styles.balanceHint}>{reserveHint}</div>
      </div>

      <div className={styles.balanceActions}>
        <Button
          className={styles.balanceActionPrimary}
          onClick={() => navigate("/patrimony")}
          type="button"
          variant="primary"
        >
          <Settings2 size={16} />
          Gerenciar reserva
        </Button>
      </div>
    </article>
  );
}
