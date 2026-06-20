import { ArrowDownCircle, ShoppingCart } from "lucide-react";
import { Button } from "@/components/atoms/Button";
import { formatCurrency } from "@/lib/format";
import styles from "./dashboard.module.css";

type BalanceHeroProps = {
  balance: number;
  projectedMonthEnd: number;
  onDeposit?: () => void;
  onSend?: () => void;
};

export function BalanceHero({ balance, projectedMonthEnd, onDeposit, onSend }: BalanceHeroProps) {
  return (
    <article className={styles.balanceHero}>
      <div>
        <div className={styles.balanceLabel}>Saldo atual</div>
        <div className={styles.balanceValue}>{formatCurrency(balance)}</div>
        <div className={styles.balanceHint}>
          Projeção fim do mês: {formatCurrency(projectedMonthEnd)}
        </div>
      </div>
      <div className={styles.balanceActions}>
        <Button className={styles.balanceActionPrimary} onClick={onDeposit} type="button" variant="secondary">
          <ArrowDownCircle size={16} />
          Registrar entrada
        </Button>
        <Button className={styles.balanceActionSecondary} onClick={onSend} type="button" variant="secondary">
          <ShoppingCart size={16} />
          Registrar compra
        </Button>
      </div>
    </article>
  );
}
