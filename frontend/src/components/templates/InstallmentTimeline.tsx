import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, List } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/atoms/Button";
import { PageHeader } from "@/components/moleculas/PageHeader";
import { useApiDiscovery } from "@/context/ApiDiscoveryContext";
import { formatCurrency } from "@/lib/format";
import {
  activeInstallmentsInYear,
  formatMonthYearShort,
  getInstallmentSpan,
  layoutInstallmentInYear,
  MONTH_LABELS,
  monthlyCommitmentInYear,
  type InstallmentTimelineItem,
} from "@/lib/installment-timeline";
import { COLLECTION_REL, fetchCollection } from "@/lib/hateoas-helpers";
import { installmentPaymentSummary, paymentMethodLabel, type PaymentMethod } from "@/lib/payment-method";
import styles from "./InstallmentTimeline.module.css";

type Card = {
  id: string;
  name: string;
  color: string;
};

function YearSelector({
  year,
  onChange,
}: {
  year: number;
  onChange: (year: number) => void;
}) {
  return (
    <div className={styles.yearControls}>
      <Button aria-label="Ano anterior" onClick={() => onChange(year - 1)} size="icon" variant="secondary">
        <ChevronLeft size={18} />
      </Button>
      <span className={styles.yearLabel}>{year}</span>
      <Button aria-label="Próximo ano" onClick={() => onChange(year + 1)} size="icon" variant="secondary">
        <ChevronRight size={18} />
      </Button>
    </div>
  );
}

function TimelineBar({
  layout,
  year,
}: {
  layout: ReturnType<typeof layoutInstallmentInYear>;
  year: number;
}) {
  const { span, segments } = layout;
  const isCash = span.paymentMethod === "CASH";
  const barColor = span.category.color || span.card?.color || "var(--fynix-accent)";
  const tooltip = [
    span.description,
    `${formatMonthYearShort(span.firstMonth)} → ${formatMonthYearShort(span.lastMonth)}`,
    `${formatCurrency(span.amountPerInstallment)}/mês · ${layout.progressLabel}`,
    installmentPaymentSummary(span),
    span.category.name,
  ].join("\n");

  return (
    <>
      {segments.map((segment, index) => (
        <div
          className={`${styles.bar} ${segment.kind === "paid" ? styles.barPaid : styles.barRemaining} ${isCash ? styles.barCash : ""}`}
          key={`${span.id}-${segment.kind}-${index}`}
          style={{
            gridColumn: `${segment.colStart} / ${segment.colEnd}`,
            background: barColor,
            ...(isCash ? { color: barColor } : {}),
          }}
          title={tooltip}
        >
          {segment.kind === "remaining" && segment.colEnd - segment.colStart >= 3 ? (
            <span className={styles.barLabel}>
              {span.currentInstallment}/{span.totalInstallments}
            </span>
          ) : null}
        </div>
      ))}
      {Array.from({ length: 12 }, (_, month) => {
        const isCurrentMonth =
          year === new Date().getFullYear() && month === new Date().getMonth();
        return (
          <div
            aria-hidden
            className={`${styles.monthCell} ${isCurrentMonth ? styles.monthCellCurrent : ""}`}
            key={`${span.id}-cell-${month}`}
          />
        );
      })}
    </>
  );
}

export function InstallmentTimeline() {
  const { links } = useApiDiscovery();
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [paymentMethodFilter, setPaymentMethodFilter] = useState<"" | PaymentMethod>("");
  const [cardFilter, setCardFilter] = useState("");
  const [installments, setInstallments] = useState<InstallmentTimelineItem[]>([]);
  const [cards, setCards] = useState<Card[]>([]);
  const [loading, setLoading] = useState(true);

  const loadInstallments = useCallback(async () => {
    const installmentsLink = links?.[COLLECTION_REL.installments];
    const cardsLink = links?.[COLLECTION_REL.cards];

    if (!installmentsLink?.href) {
      setInstallments([]);
      setCards([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const [installmentsResponse, cardsResponse] = await Promise.all([
        fetchCollection<InstallmentTimelineItem>(installmentsLink),
        cardsLink?.href ? fetchCollection<Card>(cardsLink) : Promise.resolve({ data: [] as Card[], links: {} }),
      ]);
      setInstallments(installmentsResponse.data);
      setCards(cardsResponse.data);
    } catch {
      setInstallments([]);
      setCards([]);
    } finally {
      setLoading(false);
    }
  }, [links]);

  useEffect(() => {
    void loadInstallments();
  }, [loadInstallments]);

  const filteredInstallments = useMemo(() => {
    return installments.filter((installment) => {
      if (paymentMethodFilter && installment.paymentMethod !== paymentMethodFilter) {
        return false;
      }
      if (cardFilter && installment.cardId !== cardFilter) {
        return false;
      }
      return true;
    });
  }, [cardFilter, installments, paymentMethodFilter]);

  const layouts = useMemo(() => {
    return filteredInstallments
      .map((installment) => layoutInstallmentInYear(getInstallmentSpan(installment), year))
      .filter((layout) => layout.visible)
      .sort(
        (left, right) =>
          left.span.firstMonth.getTime() - right.span.firstMonth.getTime() ||
          left.span.description.localeCompare(right.span.description, "pt-BR")
      );
  }, [filteredInstallments, year]);

  const activeCount = activeInstallmentsInYear(filteredInstallments, year);
  const cardCount = layouts.filter((layout) => layout.span.paymentMethod === "CARD").length;
  const cashCount = layouts.filter((layout) => layout.span.paymentMethod === "CASH").length;
  const monthlyTotal = monthlyCommitmentInYear(filteredInstallments, year);
  const hasActiveFilters = Boolean(paymentMethodFilter || cardFilter);
  const currentMonth = new Date().getMonth();
  const isCurrentYear = year === new Date().getFullYear();

  function clearFilters() {
    setPaymentMethodFilter("");
    setCardFilter("");
  }

  return (
    <div className={styles.page}>
      <PageHeader
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <YearSelector onChange={setYear} year={year} />
            <Link className="inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-background px-4 text-sm font-medium hover:bg-muted" to="/installments">
              <List size={16} />
              Lista de parcelamentos
            </Link>
          </div>
        }
        description="Visão anual de todos os parcelamentos — no cartão ou em dinheiro (PIX, débito, boleto etc.). A listra indica pagamento em dinheiro; barra sólida, no cartão."
        eyebrow="Saídas"
        title="Timeline de parcelamentos"
      />

      <section className={styles.summary}>
        <article className={styles.metric}>
          <div className={styles.metricLabel}>Ativos em {year}</div>
          <div className={styles.metricValue}>{activeCount}</div>
          <div className={styles.metricHint}>
            {cardCount} no cartão · {cashCount} em dinheiro
          </div>
        </article>
        <article className={styles.metric}>
          <div className={styles.metricLabel}>Comprometimento no ano</div>
          <div className={styles.metricValue}>{formatCurrency(monthlyTotal)}</div>
          <div className={styles.metricHint}>soma das parcelas × meses ativos</div>
        </article>
        <article className={styles.metric}>
          <div className={styles.metricLabel}>Mês atual</div>
          <div className={styles.metricValue}>{MONTH_LABELS[isCurrentYear ? currentMonth : 0]}</div>
          <div className={styles.metricHint}>
            {isCurrentYear ? "destacado na grade" : "selecione o ano corrente para ver o destaque"}
          </div>
        </article>
      </section>

      <section className={styles.panel}>
        <div className={styles.panelHeader}>
          <div>
            <h2 className={styles.panelTitle}>Grade anual</h2>
            <div className={styles.panelMeta}>Colunas = meses · linhas = compras parceladas</div>
          </div>
        </div>

        <div className={styles.filters}>
          <label className={styles.filterField}>
            <span className={styles.filterLabel}>Método</span>
            <select
              className={styles.filterSelect}
              onChange={(event) => {
                const value = event.target.value;
                setPaymentMethodFilter(value === "CASH" || value === "CARD" ? value : "");
                if (value !== "CARD") {
                  setCardFilter("");
                }
              }}
              value={paymentMethodFilter}
            >
              <option value="">Todos</option>
              <option value="CASH">Dinheiro</option>
              <option value="CARD">Cartão</option>
            </select>
          </label>
          {paymentMethodFilter === "CARD" ? (
            <label className={styles.filterField}>
              <span className={styles.filterLabel}>Cartão</span>
              <select
                className={styles.filterSelect}
                onChange={(event) => setCardFilter(event.target.value)}
                value={cardFilter}
              >
                <option value="">Todos os cartões</option>
                {cards.map((card) => (
                  <option key={card.id} value={card.id}>
                    {card.name}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          {hasActiveFilters ? (
            <button className={styles.clearFilter} onClick={clearFilters} type="button">
              Limpar filtros
            </button>
          ) : null}
        </div>

        <div className={styles.legend}>
          <span className={styles.legendItem}>
            <span className={styles.legendSwatch} style={{ background: "var(--fynix-accent)" }} />
            Cartão
          </span>
          <span className={styles.legendItem}>
            <span
              className={`${styles.legendSwatch} ${styles.barCash}`}
              style={{ background: "var(--fynix-accent)", color: "var(--fynix-accent)" }}
            />
            Dinheiro
          </span>
          <span className={styles.legendItem}>
            <span className={styles.legendSwatch} style={{ background: "var(--fynix-accent)", opacity: 0.55 }} />
            Parcelas pagas
          </span>
          <span className={styles.legendItem}>
            <span className={styles.legendSwatch} style={{ background: "var(--fynix-accent)" }} />
            Parcelas restantes
          </span>
          <span className={styles.legendItem}>
            <span
              className={styles.legendSwatch}
              style={{ background: "color-mix(in srgb, var(--fynix-accent) 12%, transparent)" }}
            />
            Mês atual
          </span>
        </div>

        {loading ? (
          <div className={styles.empty}>Carregando parcelamentos...</div>
        ) : layouts.length === 0 ? (
          <div className={styles.empty}>
            {hasActiveFilters
              ? "Nenhum parcelamento encontrado com os filtros selecionados. "
              : `Nenhum parcelamento ativo em ${year}. `}
            {hasActiveFilters ? (
              <button className={styles.clearFilter} onClick={clearFilters} type="button">
                Limpar filtros
              </button>
            ) : (
              <>
                <Link to="/installments">Cadastre parcelamentos</Link> ou mude o ano.
              </>
            )}
          </div>
        ) : (
          <div className={styles.scroll}>
            <div className={styles.grid}>
              <div className={styles.headerCorner}>Parcelamento</div>
              {MONTH_LABELS.map((label, index) => (
                <div
                  className={`${styles.headerCell} ${
                    isCurrentYear && index === currentMonth ? styles.headerCellCurrent : ""
                  }`}
                  key={label}
                >
                  {label}
                </div>
              ))}

              {layouts.map((layout) => (
                <Fragment key={layout.span.id}>
                  <div className={styles.rowLabel}>
                    <div className={styles.rowTitle}>{layout.span.description}</div>
                    <div className={styles.rowMeta}>
                      <span className={styles.tag}>
                        {layout.span.card ? (
                          <>
                            <span className={styles.tagDot} style={{ background: layout.span.card.color }} />
                            {layout.span.card.name}
                          </>
                        ) : (
                          paymentMethodLabel(layout.span.paymentMethod)
                        )}
                      </span>
                      <span>{installmentPaymentSummary(layout.span)}</span>
                      <span>{formatCurrency(layout.span.amountPerInstallment)}/mês</span>
                      <span>
                        {formatMonthYearShort(layout.span.firstMonth)} – {formatMonthYearShort(layout.span.lastMonth)}
                      </span>
                    </div>
                  </div>
                  <div className={styles.track}>
                    <TimelineBar layout={layout} year={year} />
                  </div>
                </Fragment>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
