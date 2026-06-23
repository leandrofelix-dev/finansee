import { countPaidInstallments } from "@/lib/installment-progress";
import { moneyAmount } from "@/lib/money";
import { paymentMethodLabel } from "@/lib/payment-method";
import { compareBooleans, compareNumbers, compareStrings } from "@/lib/table-sort";
import type {
  Cartao as Card,
  Categoria as Category,
  CategoryAllocation,
  CompraParcelada as Installment,
  DespesaFixa as FixedExpense,
  Divida as Debt,
  Entrada as Income,
  Fatura as Invoice,
  Movimentacao as Transaction,
} from "@/types/domain";

function installmentEndTimestamp(installment: Installment) {
  const end = new Date(installment.dataInicio);
  end.setMonth(end.getMonth() + installment.quantidadeParcelas - installment.parcelaInicial);
  return end.getTime();
}

function installmentPaymentLabel(installment: Installment) {
  if (installment.formaPagamento === "CARTAO") {
    return installment.cartao?.nome ?? "";
  }

  return paymentMethodLabel(installment.formaPagamento);
}

function categoryTargetValue(category: Category) {
  return category.limiteMaximo ?? category.percentualAlocacao ?? 0;
}

function categoryTargetSort(left: Category, right: Category) {
  const leftUsesMoney = left.limiteMaximo != null;
  const rightUsesMoney = right.limiteMaximo != null;

  if (leftUsesMoney !== rightUsesMoney) {
    return leftUsesMoney ? 1 : -1;
  }

  return compareNumbers(categoryTargetValue(left), categoryTargetValue(right));
}

export const installmentSortComparators = {
  description: (left: Installment, right: Installment) => compareStrings(left.descricao, right.descricao),
  category: (left: Installment, right: Installment) => compareStrings(left.categoria.nome, right.categoria.nome),
  money: (left: Installment, right: Installment) =>
    compareNumbers(moneyAmount(left.valorParcela), moneyAmount(right.valorParcela)),
  payment: (left: Installment, right: Installment) =>
    compareStrings(installmentPaymentLabel(left), installmentPaymentLabel(right)),
  progress: (left: Installment, right: Installment) =>
    compareNumbers(countPaidInstallments(left), countPaidInstallments(right)),
  endDate: (left: Installment, right: Installment) =>
    compareNumbers(installmentEndTimestamp(left), installmentEndTimestamp(right)),
} as const;

export type InstallmentSortKey = keyof typeof installmentSortComparators;

export const invoiceSortComparators = {
  card: (left: Invoice, right: Invoice) => compareStrings(left.cartao.nome, right.cartao.nome),
  month: (left: Invoice, right: Invoice) =>
    compareNumbers(left.ano * 12 + left.mes, right.ano * 12 + right.mes),
  status: (left: Invoice, right: Invoice) => compareStrings(left.status, right.status),
  money: (left: Invoice, right: Invoice) =>
    compareNumbers(moneyAmount(left.valorReal), moneyAmount(right.valorReal)),
} as const;

export type InvoiceSortKey = keyof typeof invoiceSortComparators;

export const cardSortComparators = {
  card: (left: Card, right: Card) => compareStrings(left.nome, right.nome),
  money: (left: Card, right: Card) => compareNumbers(moneyAmount(left.limite), moneyAmount(right.limite)),
  closing: (left: Card, right: Card) => compareNumbers(left.diaFechamento, right.diaFechamento),
  dueDay: (left: Card, right: Card) => compareNumbers(left.diaVencimento, right.diaVencimento),
} as const;

export type CardSortKey = keyof typeof cardSortComparators;

export function createCategorySortComparators(allocations: CategoryAllocation[]) {
  const allocationById = new Map(allocations.map((allocation) => [allocation.id, allocation]));

  return {
    category: (left: Category, right: Category) => compareStrings(left.nome, right.nome),
    target: (left: Category, right: Category) => categoryTargetSort(left, right),
    remaining: (left: Category, right: Category) =>
      compareNumbers(allocationById.get(left.id)?.restante ?? 0, allocationById.get(right.id)?.restante ?? 0),
    daily: (left: Category, right: Category) =>
      compareNumbers(
        allocationById.get(left.id)?.limiteDiario ?? 0,
        allocationById.get(right.id)?.limiteDiario ?? 0
      ),
  } as const;
}

export type CategorySortKey = "category" | "target" | "remaining" | "daily";

export const incomeSortComparators = {
  description: (left: Income, right: Income) => compareStrings(left.descricao, right.descricao),
  money: (left: Income, right: Income) => compareNumbers(moneyAmount(left.valor), moneyAmount(right.valor)),
  recurrence: (left: Income, right: Income) =>
    compareStrings(left.recurrenceLabel ?? left.tipoRecorrencia ?? "", right.recurrenceLabel ?? right.tipoRecorrencia ?? ""),
} as const;

export type IncomeSortKey = keyof typeof incomeSortComparators;

export const transactionSortComparators = {
  description: (left: Transaction, right: Transaction) => compareStrings(left.descricao, right.descricao),
  date: (left: Transaction, right: Transaction) => compareNumbers(new Date(left.data).getTime(), new Date(right.data).getTime()),
  money: (left: Transaction, right: Transaction) =>
    compareNumbers(moneyAmount(left.valor), moneyAmount(right.valor)),
} as const;

export type TransactionSortKey = keyof typeof transactionSortComparators;

export const fixedExpenseSortComparators = {
  description: (left: FixedExpense, right: FixedExpense) => compareStrings(left.descricao, right.descricao),
  category: (left: FixedExpense, right: FixedExpense) => compareStrings(left.categoria.nome, right.categoria.nome),
  money: (left: FixedExpense, right: FixedExpense) =>
    compareNumbers(moneyAmount(left.valor), moneyAmount(right.valor)),
  recurrence: (left: FixedExpense, right: FixedExpense) =>
    compareStrings(left.recurrenceLabel ?? left.tipoRecorrencia ?? "", right.recurrenceLabel ?? right.tipoRecorrencia ?? ""),
  status: (left: FixedExpense, right: FixedExpense) => {
    const now = new Date();
    const month = now.getMonth() + 1;
    const year = now.getFullYear();
    const leftPaid = Boolean(left.pagamentos?.find((payment) => payment.mes === month && payment.ano === year)?.pago);
    const rightPaid = Boolean(right.pagamentos?.find((payment) => payment.mes === month && payment.ano === year)?.pago);
    return compareBooleans(leftPaid, rightPaid);
  },
} as const;

export type FixedExpenseSortKey = keyof typeof fixedExpenseSortComparators;

export const debtSortComparators = {
  description: (left: Debt, right: Debt) => compareStrings(left.descricao, right.descricao),
  category: (left: Debt, right: Debt) =>
    compareStrings(left.categoria?.nome ?? "", right.categoria?.nome ?? ""),
  date: (left: Debt, right: Debt) => compareNumbers(new Date(left.data).getTime(), new Date(right.data).getTime()),
  status: (left: Debt, right: Debt) => compareBooleans(Boolean(left.pago), Boolean(right.pago)),
} as const;

export type DebtSortKey = keyof typeof debtSortComparators;
