import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Link, MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiDiscoveryProvider } from "@/context/ApiDiscoveryContext";
import { HideValuesProvider } from "@/hooks/useHideValues";
import { formatPeriodLabel, getFinancialPeriodRange } from "@/lib/financial-period-preview";
import { parseLocalDate, toDateInputValue } from "@/lib/form-dates";
import { DashboardPage } from "@/pages/DashboardPages";
import type { Advice } from "@/types/domain";

let accountId: string;
let now: Date;
let dashboardRequests: Array<string | null>;
const currentLabel = "31/03 – 29/04 · 2027";
const pastLabel = "28/02 – 30/03 · 2027";
const pinButton = () => screen.getByRole("button", { name: "Fixar período" });
const previousButton = () => screen.getByRole("button", { name: "Período anterior" });

function openApp(key = "session") {
  return (
    <MemoryRouter key={key}>
      <ApiDiscoveryProvider>
        <HideValuesProvider>
          <Link to="/">Início</Link>
          <Link to="/other">Outra página</Link>
          <Routes>
            <Route index element={<DashboardPage />} />
            <Route path="other" element={<p>Fora do dashboard</p>} />
          </Routes>
        </HideValuesProvider>
      </ApiDiscoveryProvider>
    </MemoryRouter>
  );
}

beforeEach(() => {
  accountId = "alice";
  now = new Date("2027-04-15T15:00:00Z");
  dashboardRequests = [];
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(now);
  vi.stubGlobal("fetch", vi.fn(async (input: string) => {
    const url = new URL(input, "http://localhost");
    if (url.pathname === "/api/v1/me") {
      return Response.json({
        data: { id: accountId, name: accountId },
        _links: {
          dashboard: { href: "/api/v1/dashboard" },
          transactions: { href: "/api/v1/transactions" },
        },
      });
    }
    if (url.pathname === "/api/v1/dashboard") {
      const reference = url.searchParams.get("referenceDate");
      dashboardRequests.push(reference);
      const period = getFinancialPeriodRange(31, reference ? parseLocalDate(reference) : now);
      return Response.json({
        data: {
          diasRestantes: 10,
          diasPeriodo: 30,
          gastoDiarioSaudavel: 0,
          alocacoesCategorias: [],
          totais: {
            rendaDisponivel: 0,
            rendaAteHoje: 0,
            rendasRestantes: 0,
            fixosProjetados: 0,
            fixosPagos: 0,
            fixosRestantes: 0,
            parcelamentosProjetados: 0,
            parcelamentoRestante: 0,
            dividasProjetadas: 0,
            faturasProjetadas: 0,
            saidasAteHoje: 0,
            saidasPeriodo: 0,
            saldoAtual: 0,
            saldoFimMes: 0,
          },
          periodo: {
            diaInicio: 31,
            inicio: toDateInputValue(period.start),
            fim: toDateInputValue(period.end),
            rotulo: formatPeriodLabel(period),
          },
        } satisfies Advice,
        _links: {},
      });
    }
    return Response.json({ data: [], _links: {} });
  }));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  localStorage.clear();
});

describe("dashboard period pin", () => {
  it("keeps the selected cycle across route changes, reload and rollover until unpinned", async () => {
    const app = render(openApp());
    await screen.findByText(currentLabel);
    await waitFor(() => expect(previousButton()).toBeEnabled());
    fireEvent.click(previousButton());
    await screen.findByText(pastLabel);
    fireEvent.click(pinButton());
    expect(pinButton()).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(screen.getByRole("link", { name: "Outra página" }));
    await screen.findByText("Fora do dashboard");
    fireEvent.click(screen.getByRole("link", { name: "Início" }));
    await screen.findByText(pastLabel);
    expect(dashboardRequests.at(-1)).toBe("2027-02-28");

    now = new Date("2027-05-15T15:00:00Z");
    vi.setSystemTime(now);
    app.unmount();
    render(openApp("reloaded"));
    await screen.findByText(pastLabel);
    expect(pinButton()).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(pinButton());
    expect(screen.getByText(pastLabel)).toBeVisible();
    expect(pinButton()).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(screen.getByRole("link", { name: "Outra página" }));
    fireEvent.click(screen.getByRole("link", { name: "Início" }));
    await screen.findByText("30/04 – 30/05 · 2027");
    expect(dashboardRequests.at(-1)).toBe(null);
  });

  it("does not reuse a pinned period for another signed-in account", async () => {
    const app = render(openApp());
    await screen.findByText(currentLabel);
    fireEvent.click(previousButton());
    await screen.findByText(pastLabel);
    fireEvent.click(pinButton());

    accountId = "bob";
    app.rerender(openApp("other-account"));
    await screen.findByText(currentLabel);
    expect(pinButton()).toHaveAttribute("aria-pressed", "false");
    expect(dashboardRequests.at(-1)).toBe(null);

    accountId = "alice";
    app.rerender(openApp("original-account"));
    await screen.findByText(pastLabel);
    expect(pinButton()).toHaveAttribute("aria-pressed", "true");
  });
});
