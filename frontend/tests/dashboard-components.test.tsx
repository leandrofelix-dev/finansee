import { Layers, PiggyBank, ShoppingBag, TrendingUp } from "lucide-react";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";

import { Button } from "@/components/atoms/Button";
import {
  buildCategoryShares,
  CategoryDistributionBar,
} from "@/components/organismos/dashboard/CategoryDistributionBar";
import { FinanceHealthBar } from "@/components/organismos/dashboard/FinanceHealthBar";
import { FinanceHealthGauge } from "@/components/organismos/dashboard/FinanceHealthGauge";
import { FinancialPeriodNavigator } from "@/components/organismos/dashboard/FinancialPeriodNavigator";
import { FixedExpensesOverview } from "@/components/organismos/dashboard/FixedExpensesOverview";
import { InstallmentsOverview } from "@/components/organismos/dashboard/InstallmentsOverview";
import { MetricCards } from "@/components/organismos/dashboard/MetricCards";
import { PatrimonyOverviewHeader } from "@/components/organismos/dashboard/PatrimonyOverviewHeader";
import { TransactionsOverview } from "@/components/organismos/dashboard/TransactionsOverview";
import { HideValuesProvider } from "@/hooks/useHideValues";
import { applyHideValues } from "@/lib/hide-values";
import type { CompraParcelada, DespesaFixa, Divida, Entrada, Fatura, Movimentacao } from "@/types/domain";

afterEach(() => {
  cleanup();
  applyHideValues(false);
  window.localStorage.setItem("finansee-hide-values", "false");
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
    render(
      <HideValuesProvider>
        <FinanceHealthGauge label="Bom" score={72} />
      </HideValuesProvider>
    );

    expect(screen.getByText("Saúde financeira do período")).toBeTruthy();
    expect(screen.getByText("Bom")).toBeTruthy();
    expect(screen.getByRole("img", { name: /Saúde financeira: Bom, 72 de 100/i })).toBeTruthy();
    expect(screen.queryByText("12/07 – 11/08")).toBeNull();
  });

  it("masks the score and zone when values are hidden", () => {
    window.localStorage.setItem("finansee-hide-values", "true");

    render(
      <HideValuesProvider>
        <FinanceHealthGauge label="Ruim" score={56} />
      </HideValuesProvider>
    );

    expect(screen.getByRole("img", { name: /Saúde financeira oculta/i })).toBeTruthy();
    expect(screen.getByText("••")).toBeTruthy();
    expect(screen.getByText("Oculto")).toBeTruthy();
    expect(screen.queryByText("56")).toBeNull();
    expect(screen.queryByText("Ruim")).toBeNull();
  });
});

describe("FinanceHealthBar", () => {
  const topics = [
    {
      contribution: 30,
      detail: "Folga ok",
      icon: TrendingUp,
      id: "folga" as const,
      label: "Sobra prevista",
      score: 85,
      value: "R$ 1.000,00",
      weight: 0.35,
    },
    {
      contribution: 15,
      detail: "Ritmo ok",
      icon: ShoppingBag,
      id: "ritmo" as const,
      label: "Gastos avulsos",
      score: 60,
      value: "R$ 200,00",
      weight: 0.25,
    },
    {
      contribution: 14,
      detail: "Carga ok",
      icon: Layers,
      id: "carga" as const,
      label: "Renda comprometida",
      score: 70,
      value: "55% da renda",
      weight: 0.2,
    },
    {
      contribution: 8,
      detail: "Reserva ok",
      icon: PiggyBank,
      id: "reserva" as const,
      label: "Reserva de emergência",
      score: 39,
      value: "R$ 7.000,00",
      weight: 0.2,
    },
  ];

  function renderBar(hidden = false) {
    if (hidden) {
      window.localStorage.setItem("finansee-hide-values", "true");
    }

    return render(
      <HideValuesProvider>
        <FinanceHealthBar
          label="Bom"
          projected={1000}
          reserveAmount={7000}
          score={72}
          spendableIncome={5000}
          topics={topics}
        />
      </HideValuesProvider>
    );
  }

  it("renders a compact health score with a collapsible topic list", () => {
    renderBar();

    expect(screen.getByText("Saúde financeira")).toBeTruthy();
    expect(screen.getByText("72")).toBeTruthy();
    expect(screen.getByText("Bom")).toBeTruthy();
    expect(screen.getByText("Péssimo")).toBeTruthy();
    expect(screen.getByText("Excelente")).toBeTruthy();
    expect(screen.queryByText("Sobra prevista")).toBeNull();
    expect(
      screen.getByRole("button", { name: /Expandir tópicos da saúde financeira: Bom, 72 pontos de 100/i })
    ).toBeTruthy();
  });

  it("opens a topic detail from the info button", () => {
    renderBar();

    fireEvent.click(
      screen.getByRole("button", { name: /Expandir tópicos da saúde financeira: Bom, 72 pontos de 100/i })
    );
    fireEvent.click(screen.getByRole("button", { name: /Sobre Sobra prevista/i }));
    expect(screen.getAllByText("Sobra prevista").length).toBeGreaterThan(0);
    expect(screen.getByText("Folga ok")).toBeTruthy();
    expect(screen.getByText("R$ 1.000,00")).toBeTruthy();
  });

  it("collapses and expands the topic list", () => {
    renderBar();

    fireEvent.click(
      screen.getByRole("button", { name: /Expandir tópicos da saúde financeira: Bom, 72 pontos de 100/i })
    );
    expect(screen.getByText("Sobra prevista")).toBeTruthy();
    expect(screen.getByText("Gastos avulsos")).toBeTruthy();
    expect(screen.getByText("Renda comprometida")).toBeTruthy();
    expect(screen.getByText("Reserva de emergência")).toBeTruthy();
    expect(screen.getByText("85")).toBeTruthy();
    expect(screen.getByText("39")).toBeTruthy();
    expect(
      screen.getByRole("button", { name: /Minimizar tópicos da saúde financeira: Bom, 72 pontos de 100/i })
    ).toHaveAttribute("aria-expanded", "true");

    fireEvent.click(
      screen.getByRole("button", { name: /Minimizar tópicos da saúde financeira: Bom, 72 pontos de 100/i })
    );
    expect(screen.queryByText("Sobra prevista")).toBeNull();
    expect(
      screen.getByRole("button", { name: /Expandir tópicos da saúde financeira: Bom, 72 pontos de 100/i })
    ).toHaveAttribute("aria-expanded", "false");
  });

  it("zeros progress fills when values are hidden", () => {
    renderBar(true);

    const fills = document.querySelectorAll(".finansee-progress-fill");
    expect(fills.length).toBeGreaterThan(0);
    fills.forEach((fill) => {
      expect((fill as HTMLElement).style.width).toBe("0%");
    });
    expect(screen.getByRole("button", { name: /Saúde financeira oculta/i })).toBeTruthy();
    expect(screen.queryByText("72")).toBeNull();
  });

  it("does not color the masked score or badge by zone", () => {
    renderBar(true);

    const maskedScore = screen.getByText("••");
    const badge = screen.getByText("Oculto");

    expect(maskedScore.getAttribute("style")).toBeNull();
    expect(badge.getAttribute("style")).toBeNull();
    expect(screen.queryByText("Bom")).toBeNull();
  });
});

describe("MetricCards", () => {
  it("derives entradas, saídas, projeção and daily average from the same receipts", () => {
    render(
      <HideValuesProvider>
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
      </HideValuesProvider>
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
      <HideValuesProvider>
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
      </HideValuesProvider>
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
      <HideValuesProvider>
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
      </HideValuesProvider>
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

describe("PatrimonyOverviewHeader", () => {
  it("shows reserve and investments slides with pager controls", () => {
    render(
      <HideValuesProvider>
        <MemoryRouter>
          <PatrimonyOverviewHeader
            actions={(slide) => (
              <Button type="button">
                {slide === "reserve" ? "Gerenciar reserva" : "Gerenciar investimentos"}
              </Button>
            )}
            investmentsAmount={1500}
            reserveAmount={12000}
          />
        </MemoryRouter>
      </HideValuesProvider>
    );

    expect(screen.getByText("Reserva de emergência")).toBeTruthy();
    expect(screen.getByText("R$ 12.000,00")).toBeTruthy();
    expect(screen.getByText("Outros investimentos")).toBeTruthy();
    expect(screen.getByText("R$ 1.500,00")).toBeTruthy();
    expect(screen.getByRole("button", { name: /Gerenciar reserva/i })).toBeTruthy();
    expect(screen.getByRole("tab", { name: "Reserva de emergência", selected: true })).toBeTruthy();

    fireEvent.click(screen.getByRole("tab", { name: "Outros investimentos" }));

    expect(screen.getByRole("tab", { name: "Outros investimentos", selected: true })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Gerenciar investimentos/i })).toBeTruthy();
  });

  it("advances to investments when the card is swiped left", () => {
    const onViewChange = vi.fn();

    render(
      <HideValuesProvider>
        <MemoryRouter>
          <PatrimonyOverviewHeader
            investmentsAmount={1500}
            onViewChange={onViewChange}
            reserveAmount={12000}
            view="reserve"
          />
        </MemoryRouter>
      </HideValuesProvider>
    );

    const viewport = screen.getByRole("group", { name: "Reserva e investimentos" });
    Object.defineProperty(viewport, "offsetWidth", { configurable: true, value: 320 });
    viewport.setPointerCapture = () => undefined;
    viewport.releasePointerCapture = () => undefined;
    viewport.hasPointerCapture = () => false;

    const PointerEventCtor =
      globalThis.PointerEvent ??
      class PointerEventPolyfill extends MouseEvent {
        pointerId: number;
        pointerType: string;
        constructor(type: string, params: PointerEventInit = {}) {
          super(type, params);
          this.pointerId = params.pointerId ?? 0;
          this.pointerType = params.pointerType ?? "";
        }
      };

    const swipe = (type: "pointerdown" | "pointermove" | "pointerup", clientX: number) => {
      viewport.dispatchEvent(
        new PointerEventCtor(type, {
          bubbles: true,
          button: 0,
          buttons: type === "pointerup" ? 0 : 1,
          cancelable: true,
          clientX,
          clientY: 40,
          pointerId: 1,
          pointerType: "touch",
        })
      );
    };

    swipe("pointerdown", 200);
    swipe("pointermove", 140);
    swipe("pointermove", 80);
    swipe("pointerup", 80);

    expect(onViewChange).toHaveBeenCalledWith("investments");
  });

  it("zeros the reserve progress bar when values are hidden", () => {
    window.localStorage.setItem("finansee-hide-values", "true");

    render(
      <HideValuesProvider>
        <MemoryRouter>
          <PatrimonyOverviewHeader
            investmentsAmount={0}
            reserveAmount={7000}
            reserveTarget={{
              marginPercent: 10,
              months: 6,
              progress: 0.39,
              remaining: 11000,
              targetAmount: 18000,
            }}
          />
        </MemoryRouter>
      </HideValuesProvider>
    );

    const fill = screen.getByRole("progressbar", { hidden: true }).firstElementChild as HTMLElement;
    expect(fill.style.width).toBe("0%");
    expect(fill.className).toContain("finansee-progress-fill");
    expect(screen.getByText("Meta: •••••• · •• meses · +••%")).toBeTruthy();
    expect(screen.queryByText(/6 meses/)).toBeNull();
    expect(screen.queryByText(/\+10%/)).toBeNull();
    expect(screen.queryByText(/39%/)).toBeNull();

    window.localStorage.setItem("finansee-hide-values", "false");
  });
});
