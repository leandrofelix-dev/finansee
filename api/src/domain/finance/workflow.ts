export type WorkflowStep = {
  id: string;
  label: string;
  done: boolean;
  hint?: string;
  amount?: number;
};

export function buildWorkflowSteps(params: {
  incomeToDate: number;
  spendableIncome: number;
  emergencyReservePaid: boolean;
  emergencyReserveAmount: number;
  emergencyReserveIsPlan?: boolean;
  fixedRemaining: number;
  fixedPaid: number;
  fixedProjected: number;
  invoicesNeedingReal: number;
  invoiceProjected: number;
  miscSpentToDate: number;
  availableForMisc: number;
}): WorkflowStep[] {
  const fixedDone = params.fixedRemaining <= 0;

  return [
    {
      id: "income",
      label: "Receita do período",
      done: params.incomeToDate > 0,
      hint: params.incomeToDate > 0 ? "Receita registrada" : "Aguardando recebimento",
      amount: params.spendableIncome,
    },
    {
      id: "reserve",
      label: "Reserva de emergência",
      done: params.emergencyReserveAmount === 0 || params.emergencyReservePaid,
      hint:
        params.emergencyReserveAmount === 0
          ? "Cadastre o aporte mensal em Reserva & investimentos"
          : params.emergencyReserveIsPlan
            ? "Aporte mensal planejado"
            : params.emergencyReservePaid
              ? "Reserva paga no período"
              : "Marque a reserva como paga",
      amount: params.emergencyReserveAmount,
    },
    {
      id: "fixed",
      label: "Demais fixos",
      done: fixedDone,
      hint: fixedDone ? "Fixos quitados" : `${formatRemaining(params.fixedRemaining)} restantes`,
      amount: params.fixedProjected,
    },
    {
      id: "invoices",
      label: "Faturas de cartão",
      done: params.invoicesNeedingReal === 0,
      hint:
        params.invoicesNeedingReal === 0
          ? "Faturas conferidas"
          : `${params.invoicesNeedingReal} fatura(s) sem valor real`,
      amount: params.invoiceProjected,
    },
    {
      id: "misc",
      label: "Gastos avulsos",
      done: params.availableForMisc >= 0 && params.miscSpentToDate > 0,
      hint: `Disponível: ${formatCurrency(params.availableForMisc)}`,
      amount: params.availableForMisc,
    },
  ];
}

function formatRemaining(value: number) {
  return formatCurrency(Math.max(0, value));
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
}
