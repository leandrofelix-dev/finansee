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
import { resolveColorGradient } from "@/lib/color-gradient";
import styles from "./InstallmentTimeline.module.css";

type Card = {
  id: string;
  nome: string;
  cor: string;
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
        <h3 className={styles.detailTitle}>{span.descricao}</h3>
        <span className={styles.detailBadge}>{progressLabel}</span>
      </div>
      <div className={styles.detailGrid}>
        <div>
          <span className={styles.detailLabel}>Parcela atual</span>
          <strong>
            {span.parcelaInicial}/{span.quantidadeParcelas}
          </strong>
        </div>
        <div>
          <span className={styles.detailLabel}>Valor mensal</span>
          <strong>{formatCurrency(span.valorParcela)}</strong>
        </div>
        <div>
          <span className={styles.detailLabel}>Vencimento</span>
          <strong>Dia {installmentDueDay(installment)}</strong>
        </div>
        <div>
          <span className={styles.detailLabel}>Pagamento</span>
          <strong>{span.cartao ? span.cartao.nome : paymentMethodLabel(span.formaPagamento)}</strong>
        </div>
      </div>
      <div className={styles.detailRange}>
        <span>{formatMonthYearShort(span.firstMonth)}</span>
        <span aria-hidden>→</span>
        <span>{formatMonthYearShort(span.lastMonth)}</span>
      </div>
      <div className={styles.detailMeta}>
        <span className={styles.detailCategory} style={{ background: span.categoria.cor }}>
          {span.categoria.nome}
        </span>
        <span className={styles.detailTotal}>Total {formatCurrency(span.valorTotal)}</span>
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
  const isCash = span.formaPagamento === "DINHEIRO";
  const baseColor = span.categoria.cor || span.cartao?.cor || undefined;
  const barGradient = resolveColorGradient(baseColor);

  return (
    <>
      {segments.map((segment, index) => (
        <button
          className={`${styles.bar} ${segment.kind === "paid" ? styles.barPaid : styles.barRemaining} ${isCash ? styles.barCash : ""} ${selected ? styles.barSelected : ""}`}
          key={`${span.id}-${segment.kind}-${index}`}
          onClick={onSelect}
          style={{
            gridColumn: `${segment.colStart} / ${segment.colEnd}`,
            ...(isCash
              ? { color: baseColor ?? "var(--financee-gradient-start)" }
              : { backgroundImage: barGradient }),
          }}
          title={`${span.descricao} · ${formatCurrency(span.valorParcela)}/mês`}
          type="button"
        >
          {segment.kind === "remaining" && segment.colEnd - segment.colStart >= 2 ? (
            <>
              <span className={styles.barText}>{span.descricao}</span>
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
      if (paymentMethodFilter && installment.formaPagamento !== paymentMethodFilter) {
        return false;
      }
      if (cardFilter && installment.cartaoId !== cardFilter) {
        return false;
      }
      return true;
    });
  }, [cardFilter, installments, paymentMethodFilter]);

  const yearMonths = useMemo(() => getYearMonths(year), [year]);

  const layouts = useMemo(() => {
    return filteredInstallments
      .map((installment) =>
        layoutInstallmentInYear(getInstallmentSpan(installment), year, installment.parcelas ?? [])
      )
      .filter((layout) => layout.visible)
      .sort(
        (left, right) =>
          left.span.firstMonth.getTime() - right.span.firstMonth.getTime() ||
          left.span.descricao.localeCompare(right.span.descricao, "pt-BR")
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
  const cardCount = layouts.filter((layout) => layout.span.formaPagamento === "CARTAO").length;
  const cashCount = layouts.filter((layout) => layout.span.formaPagamento === "DINHEIRO").length;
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
                setPaymentMethodFilter(value === "DINHEIRO" || value === "CARTAO" ? value : "");
                if (value !== "CARTAO") {
                  setCardFilter("");
                }
              }}
              value={paymentMethodFilter}
            >
              <option value="">Todos</option>
              <option value="DINHEIRO">Dinheiro</option>
              <option value="CARTAO">Cartão</option>
            </select>
          </label>
          {paymentMethodFilter === "CARTAO" ? (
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
                    {card.nome}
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
            <span className={styles.legendSwatch} style={{ backgroundImage: "var(--financee-gradient)" }} />
            Cartão
          </span>
          <span className={styles.legendItem}>
            <span className={`${styles.legendSwatch} ${styles.barCash}`} style={{ color: "var(--financee-gradient-start)" }} />
            Dinheiro
          </span>
          <span className={styles.legendItem}>
            <span className={styles.legendSwatch} style={{ backgroundImage: "var(--financee-gradient)", opacity: 0.55 }} />
            Parcelas pagas
          </span>
          <span className={styles.legendItem}>
            <span className={styles.legendSwatch} style={{ backgroundImage: "var(--financee-gradient)" }} />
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
                    <span className={styles.rowTitle}>{layout.span.descricao}</span>
                    <span className={styles.rowMeta}>
                      {formatCurrency(layout.span.valorParcela)}/mês · {layout.progressLabel}
                    </span>
                    <span className={styles.rowPayment}>
                      {layout.span.cartao ? (
                        <>
                          <span className={styles.tagDot} style={{ background: layout.span.cartao.cor }} />
                          {layout.span.cartao.nome}
                        </>
                      ) : (
                        paymentMethodLabel(layout.span.formaPagamento)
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
