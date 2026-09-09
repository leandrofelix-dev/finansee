export const DEFAULT_REAL_RETURN_RATE = 0.04;
export const DEFAULT_WITHDRAWAL_RATE = 0.04;
export const DEFAULT_RETIREMENT_AGE = 60;
export const SCENARIO_SPREAD = 0.02;
export const MIN_SCENARIO_RETURN = 0.02;
export const MAX_RETURN_RATE = 0.2;
export const MAX_WITHDRAWAL_RATE = 0.2;

export type ProjectionYear = {
  year: number;
  age: number;
  patrimonioInicial: number;
  aportes: number;
  rendimentos: number;
  patrimonioFinal: number;
  aportando: boolean;
  coastFire: boolean;
  aposentadoria: boolean;
  aportesAcumulados: number;
  rendimentosAcumulados: number;
};

export type CoastFirePoint = {
  atingido: boolean;
  jaAtingido: boolean;
  ano: number | null;
  idade: number | null;
  patrimonio: number | null;
};

export type RetirementPoint = {
  ano: number;
  idade: number;
  patrimonio: number;
  rendaMensal: number;
  salariosMinimos: number;
  totalAportado: number;
  totalRendimentos: number;
};

export type CoastFireScenarioSummary = {
  id: "conservador" | "base" | "otimista";
  rotulo: string;
  taxaRetornoPercent: number;
  coastFire: CoastFirePoint;
  aposentadoria: RetirementPoint;
};

export type CoastFireSimulation = {
  patrimonioAlvo: number;
  rendaMensalDesejada: number;
  salariosMinimosDesejados: number;
  coastFire: CoastFirePoint;
  aposentadoria: RetirementPoint;
  projecao: ProjectionYear[];
  aporteMensalNecessario: number | null;
  cenarios: CoastFireScenarioSummary[];
};

export type SimulateCoastFireInput = {
  currentAge: number;
  currentYear: number;
  currentWealth: number;
  monthlyContribution: number;
  retirementAge: number;
  realReturnRate: number;
  withdrawalRate: number;
  desiredMonthlyIncome: number;
  minimumWage: number;
  targetCoastAge?: number | null;
  reserveRemaining?: number;
};

function roundMoney(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function roundRate(value: number) {
  return Math.round((value + Number.EPSILON) * 10000) / 10000;
}

export function targetWealth(monthlyIncome: number, withdrawalRate: number): number {
  if (withdrawalRate <= 0) {
    throw new Error("A taxa de retirada deve ser maior que zero");
  }
  return roundMoney((monthlyIncome * 12) / withdrawalRate);
}

export function projectedMonthlyIncome(wealth: number, withdrawalRate: number): number {
  return roundMoney((wealth * withdrawalRate) / 12);
}

export function growYear(startWealth: number, annualContribution: number, rate: number) {
  const aportes = Math.max(0, annualContribution);
  const rendimentos = (startWealth + aportes / 2) * rate;
  const endWealth = startWealth + aportes + rendimentos;
  return {
    aportes: roundMoney(aportes),
    rendimentos: roundMoney(rendimentos),
    endWealth: roundMoney(endWealth),
  };
}

export function futureValue(present: number, rate: number, years: number): number {
  if (years <= 0) {
    return present;
  }
  return present * (1 + rate) ** years;
}

export function canCoast(wealth: number, rate: number, yearsUntilRetirement: number, target: number): boolean {
  return futureValue(wealth, rate, yearsUntilRetirement) + 1e-6 >= target;
}

export function contributingMonthsInYear(delayMonths: number, yearStep: number) {
  if (yearStep < 1) {
    return 0;
  }
  if (!Number.isFinite(delayMonths)) {
    return 0;
  }
  if (delayMonths <= 0) {
    return 12;
  }

  const delayAtYearStart = delayMonths - (yearStep - 1) * 12;
  if (delayAtYearStart >= 12) {
    return 0;
  }
  if (delayAtYearStart <= 0) {
    return 12;
  }
  return 12 - delayAtYearStart;
}

function delayMonthsForReserve(reserveRemaining: number, monthlyContribution: number) {
  const remaining = Math.max(0, reserveRemaining);
  if (remaining <= 0) {
    return 0;
  }
  if (monthlyContribution <= 0) {
    return Number.POSITIVE_INFINITY;
  }
  return Math.ceil(remaining / monthlyContribution);
}

export function requiredCoastWealth(target: number, rate: number, yearsUntilRetirement: number): number {
  if (yearsUntilRetirement <= 0) {
    return target;
  }
  return target / (1 + rate) ** yearsUntilRetirement;
}

export function requiredAnnualContribution(params: {
  currentWealth: number;
  targetCoastWealth: number;
  years: number;
  rate: number;
}): number {
  const { currentWealth, targetCoastWealth, years, rate } = params;
  if (years <= 0) {
    return 0;
  }

  const grown = futureValue(currentWealth, rate, years);
  const gap = targetCoastWealth - grown;
  if (gap <= 1e-6) {
    return 0;
  }

  if (Math.abs(rate) < 1e-12) {
    return gap / years;
  }

  const annuityFactor = ((1 + rate / 2) * ((1 + rate) ** years - 1)) / rate;
  return gap / annuityFactor;
}

function emptyCoast(): CoastFirePoint {
  return {
    atingido: false,
    jaAtingido: false,
    ano: null,
    idade: null,
    patrimonio: null,
  };
}

function buildRetirementPoint(params: {
  year: number;
  age: number;
  wealth: number;
  withdrawalRate: number;
  minimumWage: number;
  totalContributed: number;
  totalReturns: number;
}): RetirementPoint {
  const rendaMensal = projectedMonthlyIncome(params.wealth, params.withdrawalRate);
  return {
    ano: params.year,
    idade: params.age,
    patrimonio: roundMoney(params.wealth),
    rendaMensal,
    salariosMinimos: params.minimumWage > 0 ? roundRate(rendaMensal / params.minimumWage) : 0,
    totalAportado: roundMoney(params.totalContributed),
    totalRendimentos: roundMoney(params.totalReturns),
  };
}

export function projectCoastFire(input: {
  currentAge: number;
  currentYear: number;
  currentWealth: number;
  monthlyContribution: number;
  retirementAge: number;
  realReturnRate: number;
  targetWealth: number;
  withdrawalRate: number;
  minimumWage: number;
  reserveRemaining?: number;
}): { projecao: ProjectionYear[]; coastFire: CoastFirePoint; aposentadoria: RetirementPoint } {
  const yearsUntilRetirement = input.retirementAge - input.currentAge;
  const startWealth = Math.max(0, input.currentWealth);
  const monthlyContribution = Math.max(0, input.monthlyContribution);
  const delayMonths = delayMonthsForReserve(input.reserveRemaining ?? 0, monthlyContribution);

  const already =
    yearsUntilRetirement > 0 &&
    canCoast(startWealth, input.realReturnRate, yearsUntilRetirement, input.targetWealth);
  let coast = already
    ? {
        atingido: true,
        jaAtingido: true,
        ano: input.currentYear,
        idade: input.currentAge,
        patrimonio: roundMoney(startWealth),
      }
    : emptyCoast();

  const projecao: ProjectionYear[] = [
    {
      year: input.currentYear,
      age: input.currentAge,
      patrimonioInicial: roundMoney(startWealth),
      aportes: 0,
      rendimentos: 0,
      patrimonioFinal: roundMoney(startWealth),
      aportando: false,
      coastFire: Boolean(already),
      aposentadoria: yearsUntilRetirement === 0,
      aportesAcumulados: 0,
      rendimentosAcumulados: 0,
    },
  ];

  let wealth = startWealth;
  let aportesAcumulados = 0;
  let rendimentosAcumulados = 0;

  for (let step = 1; step <= yearsUntilRetirement; step += 1) {
    const year = input.currentYear + step;
    const age = input.currentAge + step;
    const yearsRemaining = yearsUntilRetirement - step;
    const investmentMonths = contributingMonthsInYear(delayMonths, step);
    const annualContribution = monthlyContribution * investmentMonths;
    const aportando = !coast.atingido && investmentMonths > 0;
    const grown = growYear(wealth, aportando ? annualContribution : 0, input.realReturnRate);
    wealth = grown.endWealth;
    aportesAcumulados += grown.aportes;
    rendimentosAcumulados += grown.rendimentos;

    if (
      !coast.atingido &&
      yearsRemaining > 0 &&
      canCoast(wealth, input.realReturnRate, yearsRemaining, input.targetWealth)
    ) {
      coast = {
        atingido: true,
        jaAtingido: false,
        ano: year,
        idade: age,
        patrimonio: wealth,
      };
    }

    projecao.push({
      year,
      age,
      patrimonioInicial: roundMoney(grown.endWealth - grown.aportes - grown.rendimentos),
      aportes: grown.aportes,
      rendimentos: grown.rendimentos,
      patrimonioFinal: wealth,
      aportando,
      coastFire: coast.atingido && coast.ano === year,
      aposentadoria: step === yearsUntilRetirement,
      aportesAcumulados: roundMoney(aportesAcumulados),
      rendimentosAcumulados: roundMoney(rendimentosAcumulados),
    });
  }

  const last = projecao[projecao.length - 1]!;
  return {
    projecao,
    coastFire: coast,
    aposentadoria: buildRetirementPoint({
      year: last.year,
      age: last.age,
      wealth: last.patrimonioFinal,
      withdrawalRate: input.withdrawalRate,
      minimumWage: input.minimumWage,
      totalContributed: last.aportesAcumulados,
      totalReturns: last.rendimentosAcumulados,
    }),
  };
}

export function scenarioRates(baseRate: number) {
  const conservador = Math.max(MIN_SCENARIO_RETURN, roundRate(baseRate - SCENARIO_SPREAD));
  const otimista = Math.min(MAX_RETURN_RATE, roundRate(baseRate + SCENARIO_SPREAD));
  return {
    conservador,
    base: roundRate(baseRate),
    otimista,
  };
}

function scenarioSummary(
  id: CoastFireScenarioSummary["id"],
  rotulo: string,
  rate: number,
  projection: ReturnType<typeof projectCoastFire>
): CoastFireScenarioSummary {
  return {
    id,
    rotulo,
    taxaRetornoPercent: roundRate(rate * 100),
    coastFire: projection.coastFire,
    aposentadoria: projection.aposentadoria,
  };
}

export function simulateCoastFire(input: SimulateCoastFireInput): CoastFireSimulation {
  if (!Number.isInteger(input.currentAge) || input.currentAge < 0 || input.currentAge > 120) {
    throw new Error("Idade atual inválida");
  }
  if (!Number.isInteger(input.retirementAge) || input.retirementAge <= input.currentAge || input.retirementAge > 120) {
    throw new Error("A idade de aposentadoria deve ser maior que a idade atual");
  }
  if (input.realReturnRate < 0 || input.realReturnRate > MAX_RETURN_RATE) {
    throw new Error("A taxa de retorno real deve estar entre 0% e 20%");
  }
  if (input.withdrawalRate <= 0 || input.withdrawalRate > MAX_WITHDRAWAL_RATE) {
    throw new Error("A taxa de retirada deve estar entre 0% (exclusive) e 20%");
  }
  if (input.desiredMonthlyIncome < 0) {
    throw new Error("A renda mensal desejada não pode ser negativa");
  }
  if (input.monthlyContribution < 0) {
    throw new Error("O aporte mensal não pode ser negativo");
  }
  if (input.minimumWage <= 0) {
    throw new Error("Salário mínimo inválido");
  }

  const patrimonioAlvo = targetWealth(input.desiredMonthlyIncome, input.withdrawalRate);
  const salariosMinimosDesejados =
    input.minimumWage > 0 ? roundRate(input.desiredMonthlyIncome / input.minimumWage) : 0;

  let monthlyContribution = input.monthlyContribution;
  let aporteMensalNecessario: number | null = null;
  const reserveRemaining = Math.max(0, input.reserveRemaining ?? 0);

  const projectWithMonthly = (monthly: number, rate = input.realReturnRate) =>
    projectCoastFire({
      currentAge: input.currentAge,
      currentYear: input.currentYear,
      currentWealth: input.currentWealth,
      monthlyContribution: monthly,
      retirementAge: input.retirementAge,
      realReturnRate: rate,
      targetWealth: patrimonioAlvo,
      withdrawalRate: input.withdrawalRate,
      minimumWage: input.minimumWage,
      reserveRemaining,
    });

  if (input.targetCoastAge != null) {
    if (!Number.isInteger(input.targetCoastAge) || input.targetCoastAge < input.currentAge) {
      throw new Error("A idade-alvo de Coast FIRE deve ser maior ou igual à idade atual");
    }
    if (input.targetCoastAge >= input.retirementAge) {
      throw new Error("A idade-alvo de Coast FIRE deve ser menor que a idade de aposentadoria");
    }

    const hitsTargetCoast = (projected: ReturnType<typeof projectCoastFire>) =>
      projected.coastFire.atingido && (projected.coastFire.idade ?? input.retirementAge) <= input.targetCoastAge!;

    const yearsToCoast = input.targetCoastAge - input.currentAge;
    const yearsFromCoast = input.retirementAge - input.targetCoastAge;
    const needed = requiredCoastWealth(patrimonioAlvo, input.realReturnRate, yearsFromCoast);
    const annual = requiredAnnualContribution({
      currentWealth: input.currentWealth,
      targetCoastWealth: needed,
      years: yearsToCoast,
      rate: input.realReturnRate,
    });

    let lo = 0;
    let hi = Math.max(Math.ceil((annual / 12) * 100) / 100, 1);
    let projected = projectWithMonthly(hi);
    while (!hitsTargetCoast(projected) && hi < 1_000_000) {
      lo = hi;
      hi = roundMoney(Math.min(hi * 2, 1_000_000));
      projected = projectWithMonthly(hi);
    }

    for (let step = 0; step < 40; step += 1) {
      const mid = roundMoney((lo + hi) / 2);
      projected = projectWithMonthly(mid);
      if (hitsTargetCoast(projected)) {
        hi = mid;
      } else {
        lo = mid;
      }
    }

    const monthly = roundMoney(Math.ceil(hi * 100) / 100);
    aporteMensalNecessario = monthly;
    monthlyContribution = monthly;
  }

  const base = projectWithMonthly(monthlyContribution);
  const rates = scenarioRates(input.realReturnRate);
  const conservador = projectWithMonthly(monthlyContribution, rates.conservador);
  const otimista = projectWithMonthly(monthlyContribution, rates.otimista);

  return {
    patrimonioAlvo,
    rendaMensalDesejada: roundMoney(input.desiredMonthlyIncome),
    salariosMinimosDesejados,
    coastFire: base.coastFire,
    aposentadoria: base.aposentadoria,
    projecao: base.projecao,
    aporteMensalNecessario,
    cenarios: [
      scenarioSummary("conservador", "Conservador", rates.conservador, conservador),
      scenarioSummary("base", "Base", rates.base, base),
      scenarioSummary("otimista", "Otimista", rates.otimista, otimista),
    ],
  };
}
