import { describe, expect, it } from "vitest";
import { buildWorkflowSteps } from "../../src/domain/finance/workflow.js";

describe("buildWorkflowSteps", () => {
  const baseParams = {
    incomeToDate: 8000,
    spendableIncome: 8000,
    emergencyReservePaid: true,
    emergencyReserveAmount: 1000,
    fixedRemaining: 0,
    fixedPaid: 2000,
    fixedProjected: 2000,
    invoicesNeedingReal: 0,
    invoiceProjected: 1500,
    miscSpentToDate: 300,
    availableForMisc: 1200,
  };

  it("marks income step done when income received", () => {
    const steps = buildWorkflowSteps(baseParams);
    const incomeStep = steps.find((step) => step.id === "income");

    expect(incomeStep?.done).toBe(true);
    expect(incomeStep?.hint).toBe("Receita registrada");
  });

  it("marks reserve step pending when amount exists but unpaid", () => {
    const steps = buildWorkflowSteps({
      ...baseParams,
      emergencyReservePaid: false,
      emergencyReserveAmount: 1000,
    });
    const reserveStep = steps.find((step) => step.id === "reserve");

    expect(reserveStep?.done).toBe(false);
    expect(reserveStep?.hint).toBe("Marque a reserva como paga");
  });

  it("points empty reserve to the patrimony monthly contribution", () => {
    const steps = buildWorkflowSteps({
      ...baseParams,
      emergencyReserveAmount: 0,
    });
    const reserveStep = steps.find((step) => step.id === "reserve");

    expect(reserveStep?.done).toBe(true);
    expect(reserveStep?.hint).toBe("Cadastre o aporte mensal em Reserva & investimentos");
  });

  it("treats a planned reserve contribution as a budget item", () => {
    const steps = buildWorkflowSteps({
      ...baseParams,
      emergencyReserveAmount: 500,
      emergencyReservePaid: true,
      emergencyReserveIsPlan: true,
    });
    const reserveStep = steps.find((step) => step.id === "reserve");

    expect(reserveStep?.hint).toBe("Aporte mensal planejado");
  });

  it("marks fixed step done when nothing remains", () => {
    const steps = buildWorkflowSteps(baseParams);
    const fixedStep = steps.find((step) => step.id === "fixed");

    expect(fixedStep?.done).toBe(true);
    expect(fixedStep?.hint).toBe("Fixos quitados");
  });

  it("flags invoices needing real value", () => {
    const steps = buildWorkflowSteps({
      ...baseParams,
      invoicesNeedingReal: 2,
    });
    const invoiceStep = steps.find((step) => step.id === "invoices");

    expect(invoiceStep?.done).toBe(false);
    expect(invoiceStep?.hint).toBe("2 fatura(s) sem valor real");
  });

  it("includes misc availability hint", () => {
    const steps = buildWorkflowSteps(baseParams);
    const miscStep = steps.find((step) => step.id === "misc");

    expect(miscStep?.done).toBe(true);
    expect(miscStep?.hint).toMatch(/Disponível: R\$/);
  });
});
