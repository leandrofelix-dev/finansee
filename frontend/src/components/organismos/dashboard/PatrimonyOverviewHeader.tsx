import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { ChevronDown, PiggyBank, TrendingUp } from "lucide-react";
import { AmountDisplay } from "@/components/moleculas/AmountDisplay";
import { DashboardSectionTitle } from "@/components/moleculas/DashboardSectionTitle";
import { useHideValues } from "@/hooks/useHideValues";
import { useIsMobile } from "@/hooks/useIsMobile";
import { formatCurrency } from "@/lib/format";
import { PATRIMONY_VIEWS, type PatrimonyView } from "@/lib/patrimony-views";
import { cn } from "@/lib/utils";
import styles from "./dashboard.module.css";

export type ReserveTargetProgress = {
  months: number;
  marginPercent: number;
  targetAmount: number;
  progress: number;
  remaining: number;
};

type PatrimonyOverviewHeaderProps = {
  actions?: ReactNode | ((view: PatrimonyView) => ReactNode);
  investmentsAmount: number;
  onViewChange?: (view: PatrimonyView) => void;
  reserveAmount: number;
  reserveTarget?: ReserveTargetProgress | null;
  view?: PatrimonyView;
};

const SWIPE_THRESHOLD_PX = 48;
const AXIS_LOCK_PX = 8;

function formatPercent(progress: number) {
  return new Intl.NumberFormat("pt-BR", {
    maximumFractionDigits: progress >= 0.1 || progress === 0 ? 0 : 1,
    style: "percent",
  }).format(Math.max(0, Math.min(1, progress)));
}

function isInteractiveTarget(target: EventTarget | null) {
  return target instanceof Element && Boolean(target.closest("button, a, input, textarea, select"));
}

export function PatrimonyOverviewHeader({
  actions,
  investmentsAmount,
  onViewChange,
  reserveAmount,
  reserveTarget = null,
  view = "reserve",
}: PatrimonyOverviewHeaderProps) {
  const { hidden } = useHideValues();
  const isMobile = useIsMobile();
  const [expanded, setExpanded] = useState(false);
  const [internalView, setInternalView] = useState<PatrimonyView>(view);
  const currentView = onViewChange ? view : internalView;
  const page = currentView === "investments" ? 1 : 0;
  const pageRef = useRef(page);
  pageRef.current = page;

  const viewportRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    lastX: number;
    axis: "undecided" | "x" | "y";
  } | null>(null);
  const [dragOffset, setDragOffset] = useState(0);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    if (!onViewChange) {
      setInternalView(view);
    }
  }, [onViewChange, view]);

  function setView(next: PatrimonyView) {
    if (!onViewChange) {
      setInternalView(next);
    }
    onViewChange?.(next);
  }

  function resolveActions(slide: PatrimonyView) {
    return typeof actions === "function" ? actions(slide) : slide === currentView ? actions : null;
  }

  function finishPointer(event: PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) {
      return;
    }

    const deltaX = drag.lastX - drag.startX;
    const wasHorizontal = drag.axis === "x";
    const currentPage = pageRef.current;

    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      try {
        event.currentTarget.releasePointerCapture(event.pointerId);
      } catch {
        // ignore
      }
    }

    dragRef.current = null;
    setDragging(false);
    setDragOffset(0);

    if (!wasHorizontal || Math.abs(deltaX) < SWIPE_THRESHOLD_PX) {
      return;
    }

    if (deltaX < 0 && currentPage === 0) {
      setView("investments");
    } else if (deltaX > 0 && currentPage === 1) {
      setView("reserve");
    }
  }

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse" && event.button !== 0) {
      return;
    }
    if (isInteractiveTarget(event.target)) {
      return;
    }

    dragRef.current = {
      axis: "undecided",
      lastX: event.clientX,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
    };
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // jsdom and some browsers throw if capture is not available.
    }
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) {
      return;
    }

    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;

    if (drag.axis === "undecided") {
      if (Math.abs(dx) < AXIS_LOCK_PX && Math.abs(dy) < AXIS_LOCK_PX) {
        return;
      }
      drag.axis = Math.abs(dx) >= Math.abs(dy) ? "x" : "y";
      if (drag.axis === "y") {
        if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
          try {
            event.currentTarget.releasePointerCapture(event.pointerId);
          } catch {
            // ignore
          }
        }
        return;
      }
      setDragging(true);
    }

    if (drag.axis !== "x") {
      return;
    }

    if (event.cancelable) {
      event.preventDefault();
    }
    drag.lastX = event.clientX;
    const width = viewportRef.current?.offsetWidth ?? 1;
    const currentPage = pageRef.current;
    const min = currentPage === 1 ? 0 : -width;
    const max = currentPage === 0 ? 0 : width;
    setDragOffset(Math.min(max, Math.max(min, dx)));
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowRight" && page === 0) {
      event.preventDefault();
      setView("investments");
    } else if (event.key === "ArrowLeft" && page === 1) {
      event.preventDefault();
      setView("reserve");
    }
  }

  const chevron = (
    <ChevronDown
      aria-hidden
      className={cn(styles.balanceHeroChevron, expanded && styles.balanceHeroChevronOpen)}
      size={18}
    />
  );

  const showReserveTarget = Boolean(reserveTarget && reserveTarget.targetAmount > 0);
  const reserveActions = resolveActions("reserve");
  const investmentActions = resolveActions("investments");

  return (
    <div className="min-w-0 md:h-full">
      <article
        aria-roledescription="carousel"
        className={cn(styles.balanceHero, !expanded && styles.balanceHeroCollapsed)}
      >
        <div
          ref={viewportRef}
          aria-label="Reserva e investimentos"
          className={styles.balanceHeroViewport}
          onKeyDown={onKeyDown}
          onPointerCancel={finishPointer}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={finishPointer}
          role="group"
          tabIndex={0}
        >
          <div
            className={styles.balanceHeroTrack}
            data-dragging={dragging ? "true" : undefined}
            style={{ transform: `translateX(calc(${-page * 100}% + ${dragOffset}px))` }}
          >
            <div
              aria-hidden={page !== 0}
              className={styles.balanceHeroSlide}
              {...(page !== 0 ? { inert: true } : {})}
            >
              <SlideHeader
                chevron={chevron}
                expanded={expanded}
                showToggle={isMobile}
                onToggle={() => setExpanded((current) => !current)}
                title="Reserva de emergência"
                titleIcon={PiggyBank}
              />
              <div className={styles.balanceAmountRow}>
                <AmountDisplay className={styles.balanceValue} value={reserveAmount} />
                {showReserveTarget ? (
                  <div className={styles.balanceAmountMeta}>
                    <span className={cn(styles.reserveTargetPercent, styles.reserveTargetPercentInline)}>
                      {hidden ? "••%" : formatPercent(reserveTarget!.progress)}
                    </span>
                  </div>
                ) : null}
              </div>
              {showReserveTarget ? <ReserveTargetBlock hidden={hidden} target={reserveTarget!} /> : null}
              {reserveActions ? (
                <div className={cn(styles.balanceActions, styles.balanceHeroDetails)}>{reserveActions}</div>
              ) : null}
            </div>

            <div
              aria-hidden={page !== 1}
              className={styles.balanceHeroSlide}
              {...(page !== 1 ? { inert: true } : {})}
            >
              <SlideHeader
                chevron={chevron}
                expanded={expanded}
                showToggle={isMobile}
                onToggle={() => setExpanded((current) => !current)}
                title="Outros investimentos"
                titleIcon={TrendingUp}
              />
              <div className={styles.balanceAmountRow}>
                <AmountDisplay className={styles.balanceValue} value={investmentsAmount} />
              </div>
              {investmentActions ? (
                <div className={cn(styles.balanceActions, styles.balanceHeroDetails)}>{investmentActions}</div>
              ) : null}
            </div>
          </div>
        </div>

        <div className={styles.balanceHeroPager} role="tablist" aria-label="Alternar reserva e investimentos">
          {PATRIMONY_VIEWS.map((slide, index) => (
            <button
              key={slide.id}
              aria-current={page === index ? "true" : undefined}
              aria-label={slide.label}
              aria-selected={page === index}
              className={styles.balanceHeroDot}
              onClick={() => setView(slide.id)}
              role="tab"
              type="button"
            />
          ))}
        </div>
      </article>
    </div>
  );
}

function SlideHeader({
  chevron,
  expanded,
  onToggle,
  showToggle,
  title,
  titleIcon: TitleIcon,
}: {
  chevron: ReactNode;
  expanded: boolean;
  onToggle: () => void;
  showToggle: boolean;
  title: string;
  titleIcon: typeof PiggyBank;
}) {
  return (
    <div className={styles.balanceHeroHeader}>
      <DashboardSectionTitle
        className="text-[length:var(--finansee-text-title)] font-semibold text-foreground"
        icon={TitleIcon}
        iconSize={15}
      >
        {title}
      </DashboardSectionTitle>
      {showToggle ? (
        <button
          aria-expanded={expanded}
          aria-label={expanded ? `Minimizar ${title}` : `Expandir ${title}`}
          className={styles.balanceHeroCollapse}
          onClick={onToggle}
          type="button"
        >
          {chevron}
        </button>
      ) : null}
    </div>
  );
}

function ReserveTargetBlock({
  hidden,
  target,
}: {
  hidden: boolean;
  target: ReserveTargetProgress;
}) {
  return (
    <div className={styles.reserveTarget}>
      <div className={cn(styles.reserveTargetMeta, styles.balanceHeroDetails)}>
        <span>
          {hidden
            ? "Meta: •••••• · •• meses · +••%"
            : `Meta: ${formatCurrency(target.targetAmount)} · ${target.months} ${target.months === 1 ? "mês" : "meses"} · +${target.marginPercent}%`}
        </span>
        <span className={styles.reserveTargetPercent}>
          {hidden ? "••%" : formatPercent(target.progress)}
        </span>
      </div>
      <div
        aria-hidden={hidden}
        aria-label={
          hidden
            ? "Progresso da reserva oculto"
            : `Progresso da reserva: ${formatPercent(target.progress)}`
        }
        aria-valuemax={100}
        aria-valuemin={0}
        aria-valuenow={hidden ? undefined : Math.round(Math.min(1, target.progress) * 100)}
        className={styles.reserveTargetTrack}
        role="progressbar"
      >
        <div
          className={cn(styles.reserveTargetFill, "finansee-progress-fill")}
          style={{
            width: `${hidden ? 0 : Math.min(100, Math.max(0, target.progress * 100))}%`,
          }}
        />
      </div>
      <div className={cn(styles.reserveTargetHint, styles.balanceHeroDetails)}>
        {hidden
          ? "Meta da reserva oculta"
          : target.remaining > 0
            ? `Faltam ${formatCurrency(target.remaining)} para a meta`
            : "Meta da reserva atingida"}
      </div>
    </div>
  );
}
