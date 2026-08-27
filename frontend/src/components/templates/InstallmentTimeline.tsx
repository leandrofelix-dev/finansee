import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import {
  Banknote,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Layers,
  List,
  Search,
  ShoppingBag,
  Tag,
  Wallet,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/atoms/Button";
import { PageHeader } from "@/components/moleculas/PageHeader";
import { TimelinePageSkeleton } from "@/components/moleculas/PageSkeletons";
import { CategoryMultiSelect } from "@/components/moleculas/CategoryMultiSelect";
import { StyledInput, StyledSelect } from "@/components/moleculas/FormControls";
import { CardSelect } from "@/components/moleculas/forms/EntitySelects";
import { CardTag, CategoryTag } from "@/components/moleculas/TableColumns";
import { formatCurrency } from "@/lib/format";
import { useApiDiscovery } from "@/context/ApiDiscoveryContext";
import {
  installmentMatchesTimelineFilters,
  timelineFiltersAreActive,
  type TimelineFilters,
} from "@/lib/installment-timeline-filters";
import {
  activeInstallmentsInYear,
  formatTimelineRangeLabel,
  getInstallmentSpan,
  getTimelineMonths,
  getTimelineRange,
  layoutInstallmentInTimeline,
  type InstallmentTimelineItem,
  type YearBarLayout,
} from "@/lib/installment-timeline";
import { COLLECTION_REL, fetchCollection, fetchResource } from "@/lib/hateoas-helpers";
import { paymentMethodLabel, type PaymentMethod } from "@/lib/payment-method";
import { getCategoryIcon } from "@/lib/category-icons";
import { installmentIsFinished, summarizeInstallments } from "@/lib/installment-progress";
import { resolveColorGradient } from "@/lib/color-gradient";
import { timelineBarColor } from "@/lib/timeline-bar-colors";
import { buildGlobalSearchUrl } from "@/lib/global-search";
import { tabToHref } from "@/lib/navigation";
import { cn } from "@/lib/utils";
import { ganttBarLabelShift } from "@/lib/gantt-bar-label";
import { useIsMobile } from "@/hooks/useIsMobile";
import type { Advice, Cartao, Categoria } from "@/types/domain";
import styles from "./InstallmentTimeline.module.css";

type Card = Cartao;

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

function TimelineToolbar({ year, onYearChange }: { year: number; onYearChange: (year: number) => void }) {
  return (
    <div className={styles.toolbarActions}>
      <YearSelector onChange={onYearChange} year={year} />
      <Link className={styles.listLink} to="/installments">
        <List size={16} />
        <span className={styles.listLinkFull}>Lista de parcelamentos</span>
        <span className={styles.listLinkShort}>Lista</span>
      </Link>
    </div>
  );
}

const LABEL_COLUMN_WIDTH = 280;
const MONTH_COLUMN_WIDTH = 140;

function ProgressTag({
  finished,
  progressLabel,
  tone = "surface",
}: {
  finished: boolean;
  progressLabel: string;
  tone?: "surface" | "bar";
}) {
  const isBar = tone === "bar";

  return (
    <span
      className={`${isBar ? styles.barMetaTag : styles.metaTag} ${finished ? (isBar ? styles.barMetaTagSuccess : styles.metaTagSuccess) : ""}`}
    >
      {finished ? <CheckCircle2 aria-hidden size={11} /> : null}
      {finished ? "Concluído" : progressLabel}
    </span>
  );
}

function PaymentTag({ layout }: { layout: YearBarLayout }) {
  if (layout.span.cartao) {
    return <CardTag color={layout.span.cartao.cor} name={layout.span.cartao.nome} />;
  }

  return (
    <span className={styles.metaTag}>
      <Banknote aria-hidden size={11} />
      {paymentMethodLabel(layout.span.formaPagamento)}
    </span>
  );
}

function TimelineRowLabel({
  installment,
  layout,
  onOpen,
}: {
  installment: InstallmentTimelineItem;
  layout: YearBarLayout;
  onOpen: () => void;
}) {
  const finished = installmentIsFinished(installment);
  const CategoryIcon = getCategoryIcon(layout.span.categoria.icone);

  return (
    <button
      className={styles.rowLabel}
      onClick={onOpen}
      title={`Abrir ${layout.span.descricao} na lista de parcelamentos`}
      type="button"
    >
      <span className={styles.rowTitleRow}>
        <ShoppingBag aria-hidden className={styles.rowTypeIcon} size={14} />
        <span className={styles.rowTitle}>{layout.span.descricao}</span>
      </span>
      <span className={styles.rowMeta}>{formatCurrency(layout.span.valorParcela)}/mês</span>
      <span className={styles.rowTags}>
        <CategoryTag
          color={layout.span.categoria.cor}
          icon={CategoryIcon}
          name={layout.span.categoria.nome}
        />
        <PaymentTag layout={layout} />
        <ProgressTag finished={finished} progressLabel={layout.progressLabel} />
      </span>
    </button>
  );
}

function GanttBar({
  installment,
  layout,
  onOpen,
}: {
  installment: InstallmentTimelineItem;
  layout: YearBarLayout;
  onOpen: () => void;
}) {
  const { span, bar, progressLabel } = layout;
  const finished = installmentIsFinished(installment);
  const barGradient = resolveColorGradient(timelineBarColor(span.id));
  const barWidth = bar.colEnd - bar.colStart;

  return (
    <button
      className={styles.bar}
      onClick={onOpen}
      style={{
        gridColumn: `${bar.colStart} / ${bar.colEnd}`,
        gridRow: 1,
        backgroundImage: barGradient,
      }}
      title={`${span.descricao} · ${progressLabel} · Abrir na lista de parcelamentos`}
      type="button"
    >
      <span className={styles.barStickySlot} data-gantt-label-slot="">
        <span className={styles.barLabel} data-gantt-label="">
          <ShoppingBag aria-hidden className={styles.barIcon} size={12} />
          <span className={styles.barText}>{span.descricao}</span>
        </span>
      </span>
      {barWidth >= 2 ? (
        <ProgressTag finished={finished} progressLabel={progressLabel} tone="bar" />
      ) : null}
    </button>
  );
}

export function InstallmentTimeline() {
  const navigate = useNavigate();
  const { links } = useApiDiscovery();
  const isMobile = useIsMobile();
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [paymentMethodFilter, setPaymentMethodFilter] = useState<"" | PaymentMethod>("");
  const [cardFilter, setCardFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [installments, setInstallments] = useState<InstallmentTimelineItem[]>([]);
  const [cards, setCards] = useState<Card[]>([]);
  const [categories, setCategories] = useState<Categoria[]>([]);
  const [financialPeriod, setFinancialPeriod] = useState<Advice["periodo"] | null>(null);
  const [showFinishedInstallments, setShowFinishedInstallments] = useState(false);
  const [summaryExpanded, setSummaryExpanded] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia("(min-width: 768px)").matches : true
  );
  const [loading, setLoading] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);
  const centeredRangeKeyRef = useRef<string | null>(null);

  const openInstallmentInList = useCallback(
    (layout: YearBarLayout) => {
      navigate(buildGlobalSearchUrl(tabToHref.installments, layout.span.descricao, layout.span.id));
    },
    [navigate]
  );

  const loadInstallments = useCallback(async () => {
    const installmentsLink = links?.[COLLECTION_REL.installments];
    const cardsLink = links?.[COLLECTION_REL.cards];
    const categoriesLink = links?.[COLLECTION_REL.categories];
    const dashboardLink = links?.dashboard;

    if (!installmentsLink?.href) {
      setInstallments([]);
      setCards([]);
      setCategories([]);
      setFinancialPeriod(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const [installmentsResponse, cardsResponse, categoriesResponse, adviceResponse] = await Promise.all([
        fetchCollection<InstallmentTimelineItem>(installmentsLink),
        cardsLink?.href ? fetchCollection<Card>(cardsLink) : Promise.resolve({ data: [] as Card[], links: {} }),
        categoriesLink?.href
          ? fetchCollection<Categoria>(categoriesLink)
          : Promise.resolve({ data: [] as Categoria[], links: {} }),
        dashboardLink?.href ? fetchResource<Advice>(dashboardLink) : Promise.resolve(null),
      ]);
      setInstallments(installmentsResponse.data);
      setCards(cardsResponse.data);
      setCategories(categoriesResponse.data);
      setFinancialPeriod(adviceResponse?.data?.periodo ?? null);
    } catch {
      setInstallments([]);
      setCards([]);
      setCategories([]);
      setFinancialPeriod(null);
    } finally {
      setLoading(false);
    }
  }, [links]);

  useEffect(() => {
    void loadInstallments();
  }, [loadInstallments]);

  const timelineFilters = useMemo<TimelineFilters>(
    () => ({
      showFinished: showFinishedInstallments,
      paymentMethod: paymentMethodFilter,
      cardId: cardFilter,
      categoryIds: categoryFilter,
      query: searchQuery,
    }),
    [cardFilter, categoryFilter, paymentMethodFilter, searchQuery, showFinishedInstallments]
  );

  const filteredInstallments = useMemo(() => {
    return installments.filter((installment) => installmentMatchesTimelineFilters(installment, timelineFilters));
  }, [installments, timelineFilters]);

  const hasHiddenFinished = useMemo(() => {
    if (showFinishedInstallments) {
      return false;
    }

    return installments.some(
      (installment) =>
        installmentIsFinished(installment) &&
        installmentMatchesTimelineFilters(installment, { ...timelineFilters, showFinished: true })
    );
  }, [installments, showFinishedInstallments, timelineFilters]);

  const timelineRange = useMemo(
    () => getTimelineRange(filteredInstallments, year),
    [filteredInstallments, year]
  );
  const timelineMonths = useMemo(
    () => getTimelineMonths(timelineRange.startMonth, timelineRange.endMonth),
    [timelineRange]
  );
  const timelineRangeLabel = useMemo(
    () => formatTimelineRangeLabel(timelineRange.startMonth, timelineRange.endMonth),
    [timelineRange]
  );

  const layouts = useMemo(() => {
    return filteredInstallments
      .map((installment) =>
        layoutInstallmentInTimeline(
          getInstallmentSpan(installment),
          timelineMonths,
          installment.parcelas ?? []
        )
      )
      .filter((layout) => layout.visible)
      .sort(
        (left, right) =>
          left.span.firstMonth.getTime() - right.span.firstMonth.getTime() ||
          left.span.descricao.localeCompare(right.span.descricao, "pt-BR")
      );
  }, [filteredInstallments, timelineMonths]);

  const activeCount = activeInstallmentsInYear(filteredInstallments, year);
  const cardCount = layouts.filter((layout) => layout.span.formaPagamento === "CARTAO").length;
  const cashCount = layouts.filter((layout) => layout.span.formaPagamento === "DINHEIRO").length;
  const periodSummary = useMemo(
    () => summarizeInstallments(filteredInstallments, financialPeriod),
    [filteredInstallments, financialPeriod]
  );
  const hasActiveFilters = timelineFiltersAreActive(timelineFilters);
  const currentMonthLine = useMemo(() => {
    const index = timelineMonths.findIndex((month) => month.isCurrent);
    return index >= 0 ? index + 0.5 : null;
  }, [timelineMonths]);
  const monthColumnCount = timelineMonths.length;
  const currentMonthIndex = useMemo(
    () => timelineMonths.findIndex((month) => month.isCurrent),
    [timelineMonths]
  );

  useEffect(() => {
    if (loading || layouts.length === 0 || currentMonthIndex < 0) return;

    const rangeKey = `${timelineRange.startMonth.getTime()}:${timelineRange.endMonth.getTime()}:${currentMonthIndex}`;
    if (centeredRangeKeyRef.current === rangeKey) return;

    let cancelled = false;
    const frame = requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (cancelled) return;
        const scroller = scrollRef.current;
        if (!scroller) return;

        const monthCenter =
          LABEL_COLUMN_WIDTH + currentMonthIndex * MONTH_COLUMN_WIDTH + MONTH_COLUMN_WIDTH / 2;
        const maxScroll = Math.max(0, scroller.scrollWidth - scroller.clientWidth);
        const nextLeft = Math.min(maxScroll, Math.max(0, monthCenter - scroller.clientWidth / 2));
        scroller.scrollTo({ left: nextLeft, behavior: "auto" });
        centeredRangeKeyRef.current = rangeKey;
      });
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, [loading, layouts.length, currentMonthIndex, timelineRange]);

  useLayoutEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller || !isMobile || layouts.length === 0) {
      return;
    }

    let frame = 0;

    const update = () => {
      frame = 0;
      const viewportLeft = scroller.getBoundingClientRect().left;
      const slots = scroller.querySelectorAll<HTMLElement>("[data-gantt-label-slot]");

      slots.forEach((slot) => {
        const label = slot.querySelector<HTMLElement>("[data-gantt-label]");
        if (!label) {
          return;
        }

        const slotRect = slot.getBoundingClientRect();
        const shift = ganttBarLabelShift({
          contentLeft: slotRect.left,
          contentWidth: slot.clientWidth,
          labelWidth: label.offsetWidth,
          viewportLeft,
        });
        label.style.transform = shift > 0.5 ? `translate3d(${shift}px, 0, 0)` : "";
      });
    };

    const onScroll = () => {
      if (frame) {
        return;
      }
      frame = requestAnimationFrame(update);
    };

    update();
    scroller.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    return () => {
      scroller.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) {
        cancelAnimationFrame(frame);
      }
      scroller.querySelectorAll<HTMLElement>("[data-gantt-label]").forEach((label) => {
        label.style.transform = "";
      });
    };
  }, [isMobile, layouts.length, loading]);

  function clearFilters() {
    setPaymentMethodFilter("");
    setCardFilter("");
    setCategoryFilter("");
    setSearchQuery("");
  }

  if (loading) {
    return (
      <div className={styles.page}>
        <TimelinePageSkeleton />
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className="hidden md:block">
        <PageHeader
          actions={<TimelineToolbar onYearChange={setYear} year={year} />}
          description="Cada parcelamento é uma barra contínua do primeiro ao último mês. A linha vertical marca o mês atual."
          eyebrow="Saídas"
          title="Timeline de parcelamentos"
        />
      </div>
      <div className={styles.mobileToolbar}>
        <TimelineToolbar onYearChange={setYear} year={year} />
      </div>

      <div className={styles.summarySection}>
        <button
          aria-expanded={summaryExpanded}
          className={styles.summaryToggle}
          onClick={() => setSummaryExpanded((current) => !current)}
          type="button"
        >
          <span className={styles.summaryToggleLabel}>
            <Layers aria-hidden size={14} />
            Resumo do período
          </span>
          {!summaryExpanded ? (
            <span className={styles.summaryTeaser}>
              {activeCount} ativos · {formatCurrency(periodSummary.remainingTotal)} restante
            </span>
          ) : null}
          <ChevronDown
            aria-hidden
            className={cn(styles.summaryChevron, summaryExpanded && styles.summaryChevronOpen)}
            size={16}
          />
        </button>

        <section className={cn(styles.summary, !summaryExpanded && styles.summaryCollapsed)}>
          <article className={styles.metric}>
            <div className={styles.metricLabel}>
              <Layers aria-hidden size={14} />
              Ativos em {year}
            </div>
            <div className={styles.metricValue}>{activeCount}</div>
            <div className={styles.metricHint}>
              <span className={styles.metricHintTag}>
                <CreditCard aria-hidden size={12} />
                {cardCount} no cartão
              </span>
              <span className={styles.metricHintTag}>
                <Banknote aria-hidden size={12} />
                {cashCount} em dinheiro
              </span>
            </div>
          </article>
          <article className={styles.metric}>
            <div className={styles.metricLabel}>
              <Wallet aria-hidden size={14} />
              Total restante
            </div>
            <div className={styles.metricValue}>{formatCurrency(periodSummary.remainingTotal)}</div>
            <div className={styles.metricHint}>soma de todas as parcelas ainda não pagas</div>
          </article>
          <article className={styles.metric}>
            <div className={styles.metricLabel}>
              <CalendarClock aria-hidden size={14} />
              A pagar no período
            </div>
            <div className={styles.metricValue}>{formatCurrency(periodSummary.monthTotal)}</div>
            <div className={styles.metricHint}>{periodSummary.monthLabel}</div>
          </article>
        </section>
      </div>

      <section className={styles.panel}>
        <div className={styles.panelHeader}>
          <div>
            <h2 className={styles.panelTitle}>{timelineRangeLabel}</h2>
            <div className={styles.panelMeta}>
              {monthColumnCount} meses · linhas = parcelamentos · linha vertical = mês atual
            </div>
          </div>
        </div>

        <div className={styles.filters}>
          <div className={`${styles.filterField} ${styles.filterFieldWide}`}>
            <span className={styles.filterLabel}>
              <Search aria-hidden size={13} />
              Busca
            </span>
            <StyledInput
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Descrição, categoria, cartão..."
              type="search"
              value={searchQuery}
            />
          </div>
          <div className={styles.filterField}>
            <span className={styles.filterLabel}>
              <Wallet aria-hidden size={13} />
              Método
            </span>
            <StyledSelect
              onChange={(event) => {
                const value = event.target.value;
                setPaymentMethodFilter(value === "DINHEIRO" || value === "CARTAO" ? value : "");
              }}
              value={paymentMethodFilter}
            >
              <option value="">Todos</option>
              <option value="DINHEIRO">Dinheiro</option>
              <option value="CARTAO">Cartão</option>
            </StyledSelect>
          </div>
          <div className={styles.filterField}>
            <span className={styles.filterLabel}>
              <CreditCard aria-hidden size={13} />
              Cartão
            </span>
            <CardSelect cards={cards} onChange={setCardFilter} value={cardFilter} />
          </div>
          <div className={`${styles.filterField} ${styles.filterFieldWide}`}>
            <span className={styles.filterLabel}>
              <Tag aria-hidden size={13} />
              Categoria
            </span>
            <CategoryMultiSelect categories={categories} onChange={setCategoryFilter} value={categoryFilter} />
          </div>
          {hasActiveFilters ? (
            <Button onClick={clearFilters} type="button" variant="ghost">
              Limpar filtros
            </Button>
          ) : null}
          <button
            aria-checked={showFinishedInstallments}
            aria-label="Mostrar finalizados"
            className={styles.finishedSwitch}
            onClick={() => setShowFinishedInstallments((current) => !current)}
            role="switch"
            type="button"
          >
            <span
              aria-hidden
              className={cn(
                styles.finishedSwitchTrack,
                showFinishedInstallments && styles.finishedSwitchTrackOn
              )}
            >
              <span
                className={cn(
                  styles.finishedSwitchThumb,
                  showFinishedInstallments && styles.finishedSwitchThumbOn
                )}
              />
            </span>
            <span className={styles.finishedSwitchLabel}>Mostrar finalizados</span>
          </button>
        </div>

        {layouts.length === 0 ? (
          <div className={styles.empty}>
            {hasActiveFilters
              ? "Nenhum parcelamento encontrado com os filtros selecionados. "
              : hasHiddenFinished
                ? "Nenhum parcelamento ativo na grade. "
                : `Nenhum parcelamento ativo em ${year}. `}
            {hasActiveFilters ? (
              <Button
                className="h-auto px-0 py-0 font-semibold text-primary underline"
                onClick={clearFilters}
                type="button"
                variant="ghost"
              >
                Limpar filtros
              </Button>
            ) : hasHiddenFinished ? (
              <Button
                className="h-auto px-0 py-0 font-semibold text-primary underline"
                onClick={() => setShowFinishedInstallments(true)}
                type="button"
                variant="ghost"
              >
                Mostrar finalizados
              </Button>
            ) : (
              <>
                <Link to="/installments">Cadastre parcelamentos</Link> ou mude o ano.
              </>
            )}
          </div>
        ) : (
          <div className={styles.scroll} ref={scrollRef}>
            <div
              className={styles.ganttWrapper}
              style={
                {
                  "--label-column-width": `${LABEL_COLUMN_WIDTH}px`,
                  "--month-column-width": `${MONTH_COLUMN_WIDTH}px`,
                  ...(currentMonthLine !== null
                    ? { "--current-month-line": String(currentMonthLine) }
                    : {}),
                } as CSSProperties
              }
            >
              {currentMonthLine !== null ? <div aria-hidden className={styles.currentMonthLine} /> : null}

              <div className={styles.headerRow}>
                <div className={styles.cornerCell}>
                  <CalendarDays aria-hidden className={styles.cornerIcon} size={16} />
                  <span className={styles.cornerEyebrow}>Parcelamento</span>
                  <span className={styles.cornerYear}>{timelineRangeLabel}</span>
                </div>
                <div
                  className={styles.monthHeads}
                  style={{
                    gridTemplateColumns: `repeat(${monthColumnCount}, ${MONTH_COLUMN_WIDTH}px)`,
                  }}
                >
                  {timelineMonths.map((month) => (
                    <div
                      className={`${styles.monthHead} ${month.index % 2 === 0 ? styles.monthColumnAlt : ""} ${month.isCurrent ? styles.monthHeadCurrent : ""}`}
                      key={`${month.year}-${month.month}`}
                    >
                      <span className={styles.monthIndex}>{String(month.month).padStart(2, "0")}</span>
                      <span className={styles.monthFull}>{month.fullName}</span>
                    </div>
                  ))}
                </div>
              </div>

              {layouts.map((layout) => {
                const installment =
                  filteredInstallments.find((item) => item.id === layout.span.id) ?? null;

                return (
                  <div className={styles.dataRow} key={layout.span.id}>
                    {installment ? (
                      <TimelineRowLabel
                        installment={installment}
                        layout={layout}
                        onOpen={() => openInstallmentInList(layout)}
                      />
                    ) : (
                      <div className={styles.rowLabelSpacer} />
                    )}
                    <div
                      className={styles.rowTrack}
                      style={{
                        gridTemplateColumns: `repeat(${monthColumnCount}, ${MONTH_COLUMN_WIDTH}px)`,
                      }}
                    >
                      {timelineMonths.map((month) => (
                        <div
                          aria-hidden
                          className={`${styles.monthBgCell} ${month.index % 2 === 0 ? styles.monthColumnAlt : ""}`}
                          key={`${month.year}-${month.month}`}
                          style={{ gridColumn: month.index + 1, gridRow: 1 }}
                        />
                      ))}
                      {installment ? (
                        <GanttBar
                          installment={installment}
                          layout={layout}
                          onOpen={() => openInstallmentInList(layout)}
                        />
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
