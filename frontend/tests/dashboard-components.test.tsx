import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";

import { BalanceHero } from "@/components/organismos/dashboard/BalanceHero";
import {
  buildCategoryShares,
  CategoryDistributionBar,
} from "@/components/organismos/dashboard/CategoryDistributionBar";
import { FinanceHealthGauge } from "@/components/organismos/dashboard/FinanceHealthGauge";
import { FinancialPeriodNavigator } from "@/components/organismos/dashboard/FinancialPeriodNavigator";
import { FixedExpensesOverview } from "@/components/organismos/dashboard/FixedExpensesOverview";
import { InstallmentsOverview } from "@/components/organismos/dashboard/InstallmentsOverview";
import { MetricCards } from "@/components/organismos/dashboard/MetricCards";
import { TransactionsOverview } from "@/components/organismos/dashboard/TransactionsOverview";
import type { CompraParcelada, DespesaFixa, Divida, Entrada, Fatura, Movimentacao } from "@/types/domain";

afterEach(() => {
  cleanup();
});

const period = {
  inicio: "2026-07-12",
  fim: "2026-08-11",
  rotulo: "12/07 – 11/08",
  diaInicio: 12,
};

const category = { id: "cat-1", nome: "Moradia", cor: "#111", icone: "home" };

const incomes: Entrada[] = [
  {
    id: "inc-1",
    descricao: "Salário",
    valor: 5000,
    recorrente: true,
    tipoRecorrencia: "MENSAL",
    diaRecorrencia: 12,
    data: "2024-01-12",
  },
];

const fixedExpenses: DespesaFixa[] = [
  {
    id: "fix-1",
    descricao: "Aluguel",
    valor: 1500,
    margemVariacao: 0,
    diaVencimento: 12,
    tipoRecorrencia: "MENSAL",
    diaRecorrencia: 12,
    mesRecorrencia: null,
    categoriaId: category.id,
    categoria: category,
    dataInicio: "2024-01-12",
    dataFim: null,
    ativo: true,
    pagamentos: [{ id: "p1", mes: 7, ano: 2026, pago: true }],
  },
];

const installments: CompraParcelada[] = [];
const debts: Divida[] = [];
const transactions: Movimentacao[] = [];

const invoices: Fatura[] = [
  {
    id: "inv-1",
    cartaoId: "card-1",
    mes: 7,
    ano: 2026,
    valorReal: 1000,
    valorEsperado: 1000,
    valorRealManual: true,
    status: "PAGA",
    cartao: {
      id: "card-1",
      nome: "Nubank",
      limite: 5000,
      diaFechamento: 10,
      diaVencimento: 17,
      cor: "#820ad1",
    },
  },
];

describe("FinancialPeriodNavigator", () => {
  it("shows the period label once and navigates previous/next/reset", () => {
    const onPrevious = vi.fn();
    const onNext = vi.fn();
    const onReset = vi.fn();

    const { rerender } = render(
      <FinancialPeriodNavigator
        isCurrentPeriod
        onNext={onNext}
        onPrevious={onPrevious}
        onReset={onReset}
        periodLabel="12/07 – 11/08"
      />
    );

    expect(screen.getByText("Período financeiro")).toBeTruthy();
    expect(screen.getByText("12/07 – 11/08")).toBeTruthy();
    expect(screen.queryByLabelText("Voltar ao período atual")).toBeNull();

    fireEvent.click(screen.getByLabelText("Período anterior"));
    fireEvent.click(screen.getByLabelText("Próximo período"));
    expect(onPrevious).toHaveBeenCalledOnce();
    expect(onNext).toHaveBeenCalledOnce();

    rerender(
      <FinancialPeriodNavigator
        isCurrentPeriod={false}
        onNext={onNext}
        onPrevious={onPrevious}
        onReset={onReset}
        periodLabel="12/06 – 11/07"
      />
    );

    fireEvent.click(screen.getByLabelText("Voltar ao período atual"));
    expect(onReset).toHaveBeenCalledOnce();
  });
});

describe("FinanceHealthGauge", () => {
  it("renders score without repeating the period label", () => {
    render(<FinanceHealthGauge label="Bom" score={72} />);

    expect(screen.getByText("Saúde financeira do período")).toBeTruthy();
    expect(screen.getByText("Bom")).toBeTruthy();
    expect(screen.getByRole("img", { name: /Saúde financeira: Bom, 72 de 100/i })).toBeTruthy();
    expect(screen.queryByText("12/07 – 11/08")).toBeNull();
  });
});

describe("MetricCards", () => {
  it("derives entradas, saídas, projeção and daily average from the same receipts", () => {
    render(
      <MemoryRouter>
        <MetricCards
          dailySpendingAllowance={999}
          debts={debts}
          expense={999}
          financeScore={{ score: 70, label: "Bom", hint: "" }}
          fixedExpenses={fixedExpenses}
          income={999}
          incomes={incomes}
          installments={installments}
          invoices={invoices}
          period={period}
          daysRemaining={31}
          periodLabel="12/07 – 11/08"
          projected={999}
          reserveAmount={0}
          transactions={transactions}
        />
      </MemoryRouter>
    );

    // income 5000 − saídas (1500 + 1000) = projeção 2500; diário = 2500/31
    const entradasCard = screen.getByText("Entradas").closest("button")!;
    const saidasCard = screen.getByText("Saídas").closest("button")!;
    const projectionCard = screen
      .getByText(/Sobra prevista no período/i)
      .closest("[data-slot=card-content]") as HTMLElement;

    expect(within(entradasCard).getByText("R$ 5.000,00")).toBeTruthy();
    expect(within(entradasCard).getByText(/Ver recebimentos previstos/)).toBeTruthy();
    expect(within(saidasCard).getByText("R$ 2.500,00")).toBeTruthy();
    expect(within(saidasCard).getByText(/Ver saídas previstas/)).toBeTruthy();
    expect(within(saidasCard).queryByText(/Período 12\/07/)).toBeNull();
    expect(within(entradasCard).queryByText(/Período 12\/07/)).toBeNull();
    expect(within(projectionCard).getByText("R$ 2.500,00")).toBeTruthy();
    expect(within(projectionCard).getByText("R$ 80,65")).toBeTruthy();
    expect(within(projectionCard).getByText(/Média diária/i)).toBeTruthy();
    expect(within(projectionCard).getByText(/Dias restantes/i)).toBeTruthy();
    expect(within(projectionCard).getByText("31")).toBeTruthy();
    expect(within(projectionCard).getByText(/teto médio por dia/i)).toBeTruthy();
  });

  it("opens expense breakdown with collapsed sections and paid tags", () => {
    render(
      <MemoryRouter>
        <MetricCards
          dailySpendingAllowance={0}
          debts={debts}
          expense={0}
          financeScore={{ score: 50, label: "Regular", hint: "" }}
          fixedExpenses={fixedExpenses}
          income={0}
          incomes={incomes}
          installments={installments}
          invoices={invoices}
          period={period}
          daysRemaining={31}
          periodLabel="12/07 – 11/08"
          projected={0}
          reserveAmount={0}
          transactions={transactions}
        />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByText("Ver saídas previstas"));

    expect(screen.getByText("Saídas do período")).toBeTruthy();
    expect(screen.getByText("Organizado por tipo entre 12/07 – 11/08.")).toBeTruthy();

    const fixosToggle = screen.getByRole("button", { name: /Gastos fixos/i });
    expect(fixosToggle.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByText("Aluguel")).toBeNull();

    fireEvent.click(fixosToggle);
    expect(fixosToggle.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByText("Aluguel")).toBeTruthy();
    expect(screen.getAllByText("Pago").length).toBeGreaterThan(0);

    const faturasToggle = screen.getByRole("button", { name: /Faturas/i });
    fireEvent.click(faturasToggle);
    expect(screen.getByText("Nubank")).toBeTruthy();
  });

  it("opens income breakdown from entradas card", () => {
    render(
      <MemoryRouter>
        <MetricCards
          dailySpendingAllowance={0}
          debts={debts}
          expense={0}
          financeScore={{ score: 50, label: "Regular", hint: "" }}
          fixedExpenses={fixedExpenses}
          income={0}
          incomes={incomes}
          installments={installments}
          invoices={invoices}
          period={period}
          daysRemaining={31}
          periodLabel="12/07 – 11/08"
          projected={0}
          reserveAmount={0}
          transactions={transactions}
        />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByText("Ver recebimentos previstos"));
    expect(screen.getByText("Entradas do período")).toBeTruthy();

    const incomeToggle = screen.getByRole("button", { name: /Recorrentes/i });
    expect(incomeToggle.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(incomeToggle);
    expect(screen.getByText("Salário")).toBeTruthy();
  });
});

describe("buildCategoryShares", () => {
  it("aggregates amounts by category and sorts by amount desc", () => {
    const shares = buildCategoryShares([
      {
        amount: 100,
        categoriaId: "a",
        categoria: { id: "a", nome: "Moradia", cor: "#111" },
      },
      {
        amount: 200,
        categoriaId: "b",
        categoria: { id: "b", nome: "Alimentação", cor: "#222" },
      },
      {
        amount: 50,
        categoriaId: "a",
        categoria: { id: "a", nome: "Moradia", cor: "#111" },
      },
      { amount: 0, categoriaId: "c", categoria: { id: "c", nome: "Ignorado", cor: "#333" } },
    ]);

    expect(shares).toHaveLength(2);
    expect(shares[0]).toMatchObject({ id: "b", nome: "Alimentação", amount: 200, percent: 200 / 350 * 100 });
    expect(shares[1]).toMatchObject({ id: "a", nome: "Moradia", amount: 150, percent: 150 / 350 * 100 });
  });
});

describe("CategoryDistributionBar", () => {
  it("renders bar and legend for category shares", () => {
    render(
      <CategoryDistributionBar
        ariaLabel="Distribuição de teste"
        shares={[
          { id: "a", nome: "Moradia", cor: "#111", amount: 1500, percent: 75 },
          { id: "b", nome: "Lazer", cor: "#222", amount: 500, percent: 25 },
        ]}
      />
    );

    expect(screen.getByLabelText("Distribuição de teste")).toBeTruthy();
    expect(screen.getByText("Moradia")).toBeTruthy();
    expect(screen.getByText("Lazer")).toBeTruthy();
    expect(screen.getByText(/75% · R\$\s*1\.500,00/)).toBeTruthy();
    expect(screen.getByText(/25% · R\$\s*500,00/)).toBeTruthy();
  });

  it("returns null when there are no shares", () => {
    const { container } = render(<CategoryDistributionBar shares={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe("FixedExpensesOverview", () => {
  it("shows category distribution for active fixed expenses", () => {
    const food = { id: "cat-food", nome: "Alimentação", cor: "#0a0", icone: "utensils" };
    render(
      <FixedExpensesOverview
        expenses={[
          ...fixedExpenses,
          {
            id: "fix-food",
            descricao: "Mercado",
            valor: 500,
            margemVariacao: 0,
            diaVencimento: 15,
            tipoRecorrencia: "MENSAL",
            diaRecorrencia: 15,
            mesRecorrencia: null,
            categoriaId: food.id,
            categoria: food,
            dataInicio: "2024-01-01",
            dataFim: null,
            ativo: true,
            pagamentos: [],
          },
          {
            id: "fix-inactive",
            descricao: "Cancelado",
            valor: 999,
            margemVariacao: 0,
            diaVencimento: 1,
            tipoRecorrencia: "MENSAL",
            diaRecorrencia: 1,
            mesRecorrencia: null,
            categoriaId: category.id,
            categoria: category,
            dataInicio: "2024-01-01",
            dataFim: null,
            ativo: false,
            pagamentos: [],
          },
        ]}
      />
    );

    expect(screen.getByLabelText("Distribuição dos gastos fixos por categoria")).toBeTruthy();
    expect(screen.getByText("Moradia")).toBeTruthy();
    expect(screen.getByText("Alimentação")).toBeTruthy();
    expect(screen.queryByText("Cancelado")).toBeNull();
  });
});

describe("TransactionsOverview", () => {
  it("shows category distribution for ad-hoc transactions", () => {
    render(
      <TransactionsOverview
        transactions={[
          {
            id: "tx-1",
            descricao: "Farmácia",
            valor: -80,
            tipo: "SAIDA",
            data: "2026-07-18",
            categoriaId: category.id,
            categoria: category,
          },
          {
            id: "tx-2",
            descricao: "Padaria",
            valor: -20,
            tipo: "SAIDA",
            data: "2026-07-19",
            categoriaId: category.id,
            categoria: category,
          },
        ]}
      />
    );

    expect(screen.getByLabelText("Distribuição dos gastos avulsos por categoria")).toBeTruthy();
    expect(screen.getByText("Moradia")).toBeTruthy();
    expect(screen.getByText(/100% · R\$\s*100,00/)).toBeTruthy();
  });
});

describe("InstallmentsOverview", () => {
  it("shows remaining installment amounts by category", () => {
    render(
      <InstallmentsOverview
        installments={[
          {
            id: "inst-1",
            descricao: "Teclado",
            valorTotal: 500,
            quantidadeParcelas: 3,
            parcelaInicial: 1,
            valorParcela: 50,
            dataInicio: "2026-07-12",
            formaPagamento: "DINHEIRO",
            categoriaId: category.id,
            categoria: category,
            parcelas: [
              { numero: 1, mes: 7, ano: 2026, pago: true },
              { numero: 2, mes: 8, ano: 2026, pago: false },
              { numero: 3, mes: 9, ano: 2026, pago: false },
            ],
          },
        ]}
      />
    );

    expect(screen.getByLabelText("Distribuição dos parcelamentos por categoria")).toBeTruthy();
    expect(screen.getByText("Moradia")).toBeTruthy();
    // remaining = 3 − 1 pago → 2 × R$ 50
    expect(screen.getByText(/100% · R\$\s*100,00/)).toBeTruthy();
  });
});

describe("BalanceHero", () => {
  it("shows reserve amount and secondary investments hint", () => {
    render(
      <MemoryRouter>
        <BalanceHero otherInvestmentsAmount={1500} reserveAmount={12000} />
      </MemoryRouter>
    );

    expect(screen.getByText("Reserva de emergência")).toBeTruthy();
    expect(screen.getByText("R$ 12.000,00")).toBeTruthy();
    expect(screen.getByText(/Outros investimentos: R\$\s*1\.500,00/)).toBeTruthy();
    expect(screen.getByRole("button", { name: /Gerenciar reserva/i })).toBeTruthy();
  });
});
