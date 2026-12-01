import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { InvoiceTimeline } from "@/components/templates/dashboard/tables/installment-invoice-tables";
import type { CompraParcelada, Fatura, Movimentacao } from "@/types/domain";
import type { Link } from "@/types/hateoas";

afterEach(() => {
  cleanup();
});

const links = (href: string): Record<string, Link> => ({ self: { href } });

const invoice = {
  id: "invoice-1",
  cartaoId: "card-1",
  mes: 12,
  ano: 2026,
  valorReal: 180,
  valorEsperado: 180,
  valorRealManual: false,
  status: "ABERTA",
  cartao: {
    id: "card-1",
    nome: "Nubank",
    limite: 5000,
    diaFechamento: 9,
    diaVencimento: 16,
    cor: "#820AD1",
  },
} as Fatura;

const transactions = [
  {
    id: "late",
    descricao: "Mercado",
    valor: 80,
    tipo: "SAIDA",
    data: "2026-11-16",
    cartaoId: "card-1",
  },
] as Movimentacao[];

const installments = [
  {
    id: "inst-1",
    descricao: "Notebook",
    valorTotal: 300,
    quantidadeParcelas: 3,
    parcelaInicial: 1,
    valorParcela: 100,
    dataInicio: "2026-10-02",
    formaPagamento: "CARTAO",
    cartaoId: "card-1",
    categoriaId: "cat-1",
    categoria: { id: "cat-1", nome: "Casa", cor: "#111", icone: "home" },
    parcelas: [{ numero: 2, pago: false, mes: 12, ano: 2026, faturaCartaoId: "invoice-1" }],
  },
] as CompraParcelada[];

function renderTimeline(
  handlers: {
    onEditCard?: (card: Fatura["cartao"]) => void;
    onEditInstallment?: (item: CompraParcelada) => void;
    onEditTransaction?: (item: Movimentacao) => void;
  } = {}
) {
  render(
    <InvoiceTimeline
      cardLinks={links("/api/v1/cartoes")}
      collectionLinks={links("/api/v1/faturas")}
      installmentLinks={links("/api/v1/compras-parceladas")}
      installments={installments}
      invoices={[invoice]}
      monthLabel="dezembro de 2026"
      onDelete={() => undefined}
      onEdit={() => undefined}
      onEditCard={handlers.onEditCard}
      onEditInstallment={handlers.onEditInstallment}
      onEditTransaction={handlers.onEditTransaction}
      onNextMonth={() => undefined}
      onPreviousMonth={() => undefined}
      totalAmount={180}
      transactionLinks={links("/api/v1/movimentacoes")}
      transactions={transactions}
    />
  );
}

describe("InvoiceTimeline composition edits", () => {
  it("opens the card, the cash purchase and the installment from the invoice", () => {
    const onEditCard = vi.fn();
    const onEditTransaction = vi.fn();
    const onEditInstallment = vi.fn();

    renderTimeline({ onEditCard, onEditTransaction, onEditInstallment });

    fireEvent.click(screen.getByRole("button", { name: "Editar cartão Nubank" }));
    fireEvent.click(screen.getByRole("button", { name: "Editar gasto Mercado" }));
    fireEvent.click(screen.getByRole("button", { name: "Editar parcelamento Notebook" }));

    expect(onEditCard).toHaveBeenCalledWith(invoice.cartao);
    expect(onEditTransaction).toHaveBeenCalledWith(transactions[0]);
    expect(onEditInstallment).toHaveBeenCalledWith(installments[0]);
  });

  it("hides composition edits when the caller does not allow them", () => {
    renderTimeline();

    expect(screen.queryByRole("button", { name: "Editar cartão Nubank" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Editar gasto Mercado" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Editar parcelamento Notebook" })).toBeNull();
  });
});
