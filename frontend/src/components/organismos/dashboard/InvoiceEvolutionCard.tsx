import { useMemo, useState } from "react";
import { CreditCard } from "lucide-react";
import { invoiceMonthYearForChargeDate } from "@finances/shared-types";

import { InvoiceEvolutionChart } from "@/components/organismos/dashboard/InvoiceEvolutionChart";
import { DashboardSectionTitle } from "@/components/moleculas/DashboardSectionTitle";
import { FilterChips } from "@/components/moleculas/FilterChips";
import { formatCurrency } from "@/lib/format";
import { buildInvoiceEvolutionPoints } from "@/lib/invoice-evolution";
import { cn } from "@/lib/utils";
import type { Cartao, Fatura } from "@/types/domain";
import dashboardStyles from "@/components/organismos/dashboard/dashboard.module.css";

const ALL_CARDS = "todos";

function currentInvoiceMonthForCards(cards: Cartao[], cartaoId?: string) {
  const today = new Date();
  const selected = cartaoId ? cards.find((card) => card.id === cartaoId) : null;

  if (selected) {
    const billing = invoiceMonthYearForChargeDate(today, selected.diaFechamento);
    return { mes: billing.month, ano: billing.year };
  }

  return { mes: today.getMonth() + 1, ano: today.getFullYear() };
}

export function InvoiceEvolutionCard({
  cards,
  invoices,
}: {
  cards: Cartao[];
  invoices: Fatura[];
}) {
  const [cardFilter, setCardFilter] = useState<string>(ALL_CARDS);

  const cardOptions = useMemo(
    () => [
      { id: ALL_CARDS, label: "Todos" },
      ...[...cards]
        .sort((left, right) => left.nome.localeCompare(right.nome, "pt-BR", { sensitivity: "base" }))
        .map((card) => ({ id: card.id, label: card.nome })),
    ],
    [cards]
  );

  const points = useMemo(
    () =>
      buildInvoiceEvolutionPoints(invoices, {
        cartaoId: cardFilter === ALL_CARDS ? undefined : cardFilter,
      }),
    [cardFilter, invoices]
  );

  const currentInvoiceMonth = useMemo(
    () =>
      currentInvoiceMonthForCards(
        cards,
        cardFilter === ALL_CARDS ? undefined : cardFilter
      ),
    [cardFilter, cards]
  );

  const total = useMemo(
    () => points.reduce((sum, point) => sum + point.total, 0),
    [points]
  );

  const meta =
    points.length === 0
      ? "Sem histórico"
      : points.length === 1
        ? `1 mês · ${formatCurrency(total)}`
        : `${points.length} meses · ${formatCurrency(total)}`;

  return (
    <article className={dashboardStyles.card} id="invoice-evolution-section">
      <div
        className={cn(
          dashboardStyles.cardHeader,
          cardOptions.length > 1 && dashboardStyles.cardHeaderWithFilters
        )}
      >
        <div className={dashboardStyles.cardHeaderMain}>
          <DashboardSectionTitle as="h2" className={dashboardStyles.cardTitle} icon={CreditCard}>
            Evolução das faturas
          </DashboardSectionTitle>
          <span className={dashboardStyles.cardMeta}>{meta}</span>
        </div>
        {cardOptions.length > 1 ? (
          <FilterChips
            aria-label="Filtrar evolução por cartão"
            className={dashboardStyles.cardHeaderFilters}
            onChange={setCardFilter}
            options={cardOptions}
            value={cardFilter}
          />
        ) : null}
      </div>
      <div className={dashboardStyles.cardBody}>
        <InvoiceEvolutionChart currentInvoiceMonth={currentInvoiceMonth} data={points} />
      </div>
    </article>
  );
}
