import { useRef, useState } from "react";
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

const SWIPE_THRESHOLD_PX = 48;

function slideIndex(slide: BalanceSlide) {
  return slide === "reserve" ? 0 : 1;
}

export function BalanceHero({
  balance,
  projectedMonthEnd,
  reserveAmount,
  otherInvestmentsAmount = 0,
  onDeposit,
  onSend,
}: BalanceHeroProps) {
  const navigate = useNavigate();
  const touchStartRef = useRef<{ x: number; y: number; locked: boolean } | null>(null);
  const [activeSlide, setActiveSlide] = useState<BalanceSlide>("reserve");
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const activeIndex = slideIndex(activeSlide);

  const reserveHint =
    otherInvestmentsAmount > 0
      ? `Outros investimentos: ${formatCurrency(otherInvestmentsAmount)}`
      : "Seu patrimônio seguro é o seu futuro!";

  function clampDragOffset(offset: number) {
    if (activeIndex === 0 && offset > 0) {
      return offset * 0.3;
    }

    if (activeIndex === slides.length - 1 && offset < 0) {
      return offset * 0.3;
    }

    return offset;
  }

  function handleTouchStart(event: React.TouchEvent<HTMLDivElement>) {
    const touch = event.touches[0];
    touchStartRef.current = { x: touch.clientX, y: touch.clientY, locked: false };
    setIsDragging(true);
  }

  function handleTouchMove(event: React.TouchEvent<HTMLDivElement>) {
    const start = touchStartRef.current;
    if (!start) return;

    const touch = event.touches[0];
    const deltaX = touch.clientX - start.x;
    const deltaY = touch.clientY - start.y;

    if (!start.locked) {
      if (Math.abs(deltaX) < 8 && Math.abs(deltaY) < 8) {
        return;
      }

      start.locked = Math.abs(deltaX) > Math.abs(deltaY);
      if (!start.locked) {
        return;
      }
    }

    setDragOffset(clampDragOffset(deltaX));
  }

  function finishSwipe() {
    if (dragOffset <= -SWIPE_THRESHOLD_PX && activeIndex < slides.length - 1) {
      setActiveSlide(slides[activeIndex + 1].id);
    } else if (dragOffset >= SWIPE_THRESHOLD_PX && activeIndex > 0) {
      setActiveSlide(slides[activeIndex - 1].id);
    }

    setDragOffset(0);
    setIsDragging(false);
    touchStartRef.current = null;
  }

  function handleTouchEnd() {
    finishSwipe();
  }

  function handleTouchCancel() {
    setDragOffset(0);
    setIsDragging(false);
    touchStartRef.current = null;
  }

  return (
    <article className={styles.balanceHero}>
      <div className={styles.balanceCarousel}>
        <div
          className={styles.balanceSlideViewport}
          onTouchCancel={handleTouchCancel}
          onTouchEnd={handleTouchEnd}
          onTouchMove={handleTouchMove}
          onTouchStart={handleTouchStart}
        >
          <div
            className={styles.balanceSlideTrack}
            style={{
              transform: `translateX(calc(-${activeIndex * 100}% + ${dragOffset}px))`,
              transition: isDragging ? "none" : undefined,
            }}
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
