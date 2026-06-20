import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, CircleDot, List } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/atoms/Button";
import { PageHeader } from "@/components/moleculas/PageHeader";
import { formatCurrency } from "@/lib/format";
import { useApiDiscovery } from "@/context/ApiDiscoveryContext";
import {
  activeInstallmentsInYear,
  formatMonthYearLong,
  formatMonthYearShort,
  getInstallmentSpan,
  getYearMonths,
  installmentDueDay,
  layoutInstallmentInYear,
  monthlyCommitmentInYear,
  type InstallmentTimelineItem,
  type YearBarLayout,
} from "@/lib/installment-timeline";
import { COLLECTION_REL, fetchCollection } from "@/lib/hateoas-helpers";
import { paymentMethodLabel, type PaymentMethod } from "@/lib/payment-method";
import styles from "./InstallmentTimeline.module.css";

type Card = {
  id: string;
  name: string;
  color: string;
};

function YearSelector({ year, onChange }: { year: number; onChange: (year: number) => void }) {
  return (
    <div className={styles.monthControls}>
      <Button aria-label="Ano anterior" onClick={() => onChange(year - 1)} size="icon" variant="secondary">
        <ChevronLeft size={18} />
      </Button>
      <span className={styles.monthLabel}>{year}</span>
      <Button aria-label="Próximo ano" onClick={() => onChange(year + 1)} size="icon" variant="secondary">
        <ChevronRight size={18} />
      </Button>
    </div>
  );
}

function TimelineDetailCard({ layout, installment }: { layout: YearBarLayout; installment: InstallmentTimelineItem }) {
  const { span, progressLabel } = layout;

  return (
    <article className={styles.detailCard}>
      <div className={styles.detailHeader}>
        <h3 className={styles.detailTitle}>{span.description}</h3>
        <span className={styles.detailBadge}>{progressLabel}</span>
      </div>
      <div className={styles.detailGrid}>
        <div>
          <span className={styles.detailLabel}>Parcela atual</span>
          <strong>
            {span.currentInstallment}/{span.totalInstallments}
          </strong>
        </div>
        <div>
          <span className={styles.detailLabel}>Valor mensal</span>
          <strong>{formatCurrency(span.amountPerInstallment)}</strong>
        </div>
        <div>
          <span className={styles.detailLabel}>Vencimento</span>
          <strong>Dia {installmentDueDay(installment)}</strong>
        </div>
        <div>
          <span className={styles.detailLabel}>Pagamento</span>
          <strong>{span.card ? span.card.name : paymentMethodLabel(span.paymentMethod)}</strong>
        </div>
      </div>
      <div className={styles.detailRange}>
        <span>{formatMonthYearShort(span.firstMonth)}</span>
        <span aria-hidden>→</span>
        <span>{formatMonthYearShort(span.lastMonth)}</span>
      </div>
      <div className={styles.detailMeta}>
        <span className={styles.detailCategory} style={{ background: span.category.color }}>
          {span.category.name}
        </span>
        <span className={styles.detailTotal}>Total {formatCurrency(span.totalAmount)}</span>
      </div>
    </article>
  );
}

function GanttBarSegments({
  layout,
  selected,
  onSelect,
}: {
  layout: YearBarLayout;
  selected: boolean;
  onSelect: () => void;
}) {
  const { span, segments, progressLabel } = layout;
  const isCash = span.paymentMethod === "CASH";
  const barColor = span.category.color || span.card?.color || "var(--fynix-accent)";

  return (
    <>
      {segments.map((segment, index) => (
        <button
          className={`${styles.bar} ${segment.kind === "paid" ? styles.barPaid : styles.barRemaining} ${isCash ? styles.barCash : ""} ${selected ? styles.barSelected : ""}`}
          key={`${span.id}-${segment.kind}-${index}`}
          onClick={onSelect}
          style={{
            gridColumn: `${segment.colStart} / ${segment.colEnd}`,
            background: isCash ? undefined : barColor,
            ...(isCash ? { color: barColor } : {}),
          }}
          title={`${span.description} · ${formatCurrency(span.amountPerInstallment)}/mês`}
          type="button"
        >
          {segment.kind === "remaining" && segment.colEnd - segment.colStart >= 2 ? (
            <>
              <span className={styles.barText}>{span.description}</span>
              <span className={styles.barMeta}>{progressLabel}</span>
              <CircleDot className={styles.barIcon} size={14} />
            </>
          ) : null}
        </button>
      ))}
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
  const [selectedId, setSelectedId] = useState<string | null>(null);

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

  const yearMonths = useMemo(() => getYearMonths(year), [year]);

  const layouts = useMemo(() => {
    return filteredInstallments
      .map((installment) =>
        layoutInstallmentInYear(getInstallmentSpan(installment), year, installment.parcels ?? [])
      )
      .filter((layout) => layout.visible)
      .sort(
        (left, right) =>
          left.span.firstMonth.getTime() - right.span.firstMonth.getTime() ||
          left.span.description.localeCompare(right.span.description, "pt-BR")
      );
  }, [filteredInstallments, year]);

  useEffect(() => {
    if (selectedId && !layouts.some((layout) => layout.span.id === selectedId)) {
      setSelectedId(null);
    }
  }, [layouts, selectedId]);

  const selectedLayout = layouts.find((layout) => layout.span.id === selectedId) ?? null;
  const selectedInstallment = installments.find((item) => item.id === selectedId) ?? null;
  const activeCount = activeInstallmentsInYear(filteredInstallments, year);
  const cardCount = layouts.filter((layout) => layout.span.paymentMethod === "CARD").length;
  const cashCount = layouts.filter((layout) => layout.span.paymentMethod === "CASH").length;
  const yearlyTotal = monthlyCommitmentInYear(filteredInstallments, year);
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
            <Link className={styles.listLink} to="/installments">
              <List size={16} />
              Lista de parcelamentos
            </Link>
          </div>
        }
        description="Grade anual estilo Gantt — cada coluna é um mês; barras sólidas no cartão, listradas em dinheiro."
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
          <div className={styles.metricValue}>{formatCurrency(yearlyTotal)}</div>
          <div className={styles.metricHint}>soma das parcelas × meses ativos</div>
        </article>
        <article className={styles.metric}>
          <div className={styles.metricLabel}>Mês atual</div>
          <div className={styles.metricValue}>{formatMonthYearLong(year, isCurrentYear ? currentMonth : 0)}</div>
          <div className={styles.metricHint}>
            {isCurrentYear ? "destacado na grade" : "volte ao ano corrente"}
          </div>
        </article>
      </section>

      {selectedLayout && selectedInstallment ? (
        <TimelineDetailCard installment={selectedInstallment} layout={selectedLayout} />
      ) : null}

      <section className={styles.panel}>
        <div className={styles.panelHeader}>
          <div>
            <h2 className={styles.panelTitle}>{year}</h2>
            <div className={styles.panelMeta}>Linhas = parcelamentos · colunas = meses do ano</div>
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
            <span className={`${styles.legendSwatch} ${styles.barCash}`} style={{ color: "var(--fynix-accent)" }} />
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
            <div
              className={styles.gantt}
              style={{ gridTemplateColumns: `minmax(200px, 240px) repeat(12, minmax(52px, 1fr))` }}
            >
              <div className={styles.cornerCell}>
                <span className={styles.cornerEyebrow}>Parcelamento</span>
              </div>

              {yearMonths.map((month) => (
                <div
                  className={`${styles.monthHead} ${month.isCurrent ? styles.monthHeadCurrent : ""}`}
                  key={month.index}
                >
                  <span className={styles.monthShort}>{month.label}</span>
                  <span className={styles.monthFull}>{month.fullName}</span>
                </div>
              ))}

              {layouts.map((layout) => (
                <Fragment key={layout.span.id}>
                  <button
                    className={`${styles.rowLabel} ${selectedId === layout.span.id ? styles.rowLabelSelected : ""}`}
                    onClick={() => setSelectedId(layout.span.id)}
                    type="button"
                  >
                    <span className={styles.rowTitle}>{layout.span.description}</span>
                    <span className={styles.rowMeta}>
                      {formatCurrency(layout.span.amountPerInstallment)}/mês · {layout.progressLabel}
                    </span>
                    <span className={styles.rowPayment}>
                      {layout.span.card ? (
                        <>
                          <span className={styles.tagDot} style={{ background: layout.span.card.color }} />
                          {layout.span.card.name}
                        </>
                      ) : (
                        paymentMethodLabel(layout.span.paymentMethod)
                      )}
                    </span>
                  </button>

                  <div
                    className={styles.track}
                    style={{ gridColumn: "2 / -1", gridTemplateColumns: "repeat(12, minmax(52px, 1fr))" }}
                  >
                    {yearMonths.map((month) => (
                      <div
                        aria-hidden
                        className={`${styles.monthCell} ${month.isCurrent ? styles.monthCellCurrent : ""}`}
                        key={`${layout.span.id}-${month.index}`}
                      />
                    ))}
                    <GanttBarSegments
                      layout={layout}
                      onSelect={() => setSelectedId(layout.span.id)}
                      selected={selectedId === layout.span.id}
                    />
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
