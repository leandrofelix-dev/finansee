import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowDownCircle, PiggyBank, Settings2, ShoppingCart, Wallet } from "lucide-react";
import { Button } from "@/components/atoms/Button";
import { formatCurrency } from "@/lib/format";
import styles from "./dashboard.module.css";

type BalanceSlide = "reserve" | "balance";

type BalanceHeroProps = {
  balance: number;
  projectedMonthEnd: number;
  reserveAmount: number;
  otherInvestmentsAmount?: number;
  onDeposit?: () => void;
  onSend?: () => void;
};

const slides: Array<{ id: BalanceSlide; label: string }> = [
  { id: "reserve", label: "Reserva" },
  { id: "balance", label: "Saldo atual" },
];

export function BalanceHero({
  balance,
  projectedMonthEnd,
  reserveAmount,
  otherInvestmentsAmount = 0,
  onDeposit,
  onSend,
}: BalanceHeroProps) {
  const navigate = useNavigate();
  const [activeSlide, setActiveSlide] = useState<BalanceSlide>("reserve");

  const reserveHint =
    otherInvestmentsAmount > 0
      ? `Outros investimentos: ${formatCurrency(otherInvestmentsAmount)}`
      : "Seu patrimônio seguro é o seu futuro!";

  return (
    <article className={styles.balanceHero}>
      <div className={styles.balanceCarousel}>
        <div className={styles.balanceSlideViewport}>
          <div
            className={styles.balanceSlideTrack}
            style={{ transform: `translateX(-${activeSlide === "reserve" ? 0 : 100}%)` }}
          >
          <div className={styles.balanceSlide}>
            <div className={styles.balanceLabel}>
              <PiggyBank aria-hidden className={styles.balanceLabelIcon} size={14} />
              Reserva de emergência
            </div>
            <div className={styles.balanceValue}>{formatCurrency(reserveAmount)}</div>
            <div className={styles.balanceHint}>{reserveHint}</div>
          </div>

          <div className={styles.balanceSlide}>
            <div className={styles.balanceLabel}>
              <Wallet aria-hidden className={styles.balanceLabelIcon} size={14} />
              Saldo atual
            </div>
            <div className={styles.balanceValue}>{formatCurrency(balance)}</div>
            <div className={styles.balanceHint}>Projeção fim do mês: {formatCurrency(projectedMonthEnd)}</div>
          </div>
          </div>
        </div>

        <div aria-label="Alternar visualização do saldo" className={styles.balanceDots} role="tablist">
          {slides.map((slide) => (
            <button
              key={slide.id}
              aria-label={slide.label}
              aria-selected={activeSlide === slide.id}
              className={activeSlide === slide.id ? `${styles.balanceDot} ${styles.balanceDotActive}` : styles.balanceDot}
              onClick={() => setActiveSlide(slide.id)}
              role="tab"
              type="button"
            />
          ))}
        </div>
      </div>

      <div className={styles.balanceActions}>
        {activeSlide === "reserve" ? (
          <Button
            className={styles.balanceActionPrimary}
            onClick={() => navigate("/patrimony")}
            type="button"
            variant="primary"
          >
            <Settings2 size={16} />
            Gerenciar reserva
          </Button>
        ) : (
          <>
            <Button className={styles.balanceActionPrimary} onClick={onDeposit} type="button" variant="primary">
              <ArrowDownCircle size={16} />
              Registrar entrada
            </Button>
            <Button className={styles.balanceActionSecondary} onClick={onSend} type="button" variant="secondary">
              <ShoppingCart size={16} />
              Registrar compra
            </Button>
          </>
        )}
      </div>
    </article>
  );
}
