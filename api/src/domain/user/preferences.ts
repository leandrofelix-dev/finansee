import { prisma } from "../../infrastructure/prisma/client.js";
import {
  formatPeriodLabel,
  getFinancialPeriodRange,
  getPeriodPaymentKey,
  type DateRange,
} from "../finance/financial-period.js";
import { dateKeyFromDate } from "../retirement/age.js";
import { DEFAULT_REAL_RETURN_RATE, DEFAULT_RETIREMENT_AGE, DEFAULT_WITHDRAWAL_RATE } from "../retirement/coast-fire.js";

export const DEFAULT_EMERGENCY_RESERVE_TARGET_MONTHS = 3;
export const MIN_EMERGENCY_RESERVE_TARGET_MONTHS = 1;
export const MAX_EMERGENCY_RESERVE_TARGET_MONTHS = 36;

/** Margem padrão sobre gastos fixos para cobrir variação (avulsos, imprevistos). */
export const DEFAULT_EMERGENCY_RESERVE_MARGIN_PERCENT = 20;
export const MIN_EMERGENCY_RESERVE_MARGIN_PERCENT = 0;
export const MAX_EMERGENCY_RESERVE_MARGIN_PERCENT = 100;

export type RetirementPlanPreferences = {
  birthDate: string | null;
  retirementAge: number;
  plannedMonthlyContribution: number;
  plannedReserveContribution: number;
  desiredMonthlyIncome: number;
  realReturnRatePercent: number;
  withdrawalRatePercent: number;
  targetCoastAge: number | null;
};

export type UserPreferences = {
  financialPeriodStartDay: number;
  emergencyReserveTargetMonths: number;
  emergencyReserveMarginPercent: number;
  accentColor: string | null;
} & RetirementPlanPreferences;

const PREFERENCES_SELECT = {
  financialPeriodStartDay: true,
  emergencyReserveTargetMonths: true,
  emergencyReserveMarginPercent: true,
  accentColor: true,
  birthDate: true,
  retirementAge: true,
  plannedMonthlyContribution: true,
  plannedReserveContribution: true,
  desiredMonthlyIncome: true,
  realReturnRatePercent: true,
  withdrawalRatePercent: true,
  targetCoastAge: true,
} as const;

const ACCENT_HEX = /^#([0-9a-fA-F]{6})$/;

export function plannedMonthlyAportesTotal(preferences: {
  plannedMonthlyContribution?: number | null;
  plannedReserveContribution?: number | null;
}) {
  return Math.max(0, preferences.plannedReserveContribution ?? 0) + Math.max(0, preferences.plannedMonthlyContribution ?? 0);
}

export type PlannedAporteAllocation = {
  monthlyTotal: number;
  toReserve: number;
  toInvestments: number;
  remaining: number;
  complete: boolean;
  monthsUntilComplete: number | null;
};

export function allocatePlannedAporte(input: {
  monthlyTotal: number;
  currentReserve: number;
  reserveTarget: number;
}): PlannedAporteAllocation {
  const monthlyTotal = Math.max(0, Math.round(input.monthlyTotal * 100) / 100);
  const remaining = Math.max(0, Math.round((input.reserveTarget - input.currentReserve) * 100) / 100);
  const complete = remaining <= 0;

  if (complete) {
    return {
      monthlyTotal,
      toReserve: 0,
      toInvestments: monthlyTotal,
      remaining: 0,
      complete: true,
      monthsUntilComplete: 0,
    };
  }

  return {
    monthlyTotal,
    toReserve: monthlyTotal,
    toInvestments: 0,
    remaining,
    complete: false,
    monthsUntilComplete: monthlyTotal > 0 ? Math.ceil(remaining / monthlyTotal) : null,
  };
}

export function computeEmergencyReserveTarget(params: {
  fixedProjected: number;
  emergencyReserveContribution?: number;
  installmentProjected?: number;
  debtProjected?: number;
  invoiceProjected?: number;
  months: number;
  marginPercent: number;
}) {
  const essentialFixed = Math.max(
    0,
    params.fixedProjected - Math.max(0, params.emergencyReserveContribution ?? 0)
  );
  const monthlyCommitted =
    essentialFixed +
    Math.max(0, params.installmentProjected ?? 0) +
    Math.max(0, params.debtProjected ?? 0) +
    Math.max(0, params.invoiceProjected ?? 0);
  const monthlyBaseline = monthlyCommitted * (1 + Math.max(0, params.marginPercent) / 100);
  const targetAmount = Math.max(0, monthlyBaseline * params.months);

  return {
    essentialFixed: monthlyCommitted,
    monthlyBaseline,
    targetAmount,
  };
}

export async function getUserFinancialPeriod(
  usuarioId: string,
  referenceDate = new Date()
): Promise<{ period: DateRange; startDay: number; label: string; paymentKey: { month: number; year: number } }> {
  const user = await prisma.usuario.findUnique({
    where: { id: usuarioId },
    select: { financialPeriodStartDay: true },
  });
  const startDay = user?.financialPeriodStartDay ?? 1;
  const period = getFinancialPeriodRange(startDay, referenceDate);

  return {
    period,
    startDay,
    label: formatPeriodLabel(period),
    paymentKey: getPeriodPaymentKey(period),
  };
}

function mapPreferences(user: {
  financialPeriodStartDay: number;
  emergencyReserveTargetMonths: number;
  emergencyReserveMarginPercent: number;
  accentColor: string | null;
  birthDate: Date | null;
  retirementAge: number;
  plannedMonthlyContribution: number;
  plannedReserveContribution: number;
  desiredMonthlyIncome: number;
  realReturnRatePercent: number;
  withdrawalRatePercent: number;
  targetCoastAge: number | null;
} | null): UserPreferences {
  return {
    financialPeriodStartDay: user?.financialPeriodStartDay ?? 1,
    emergencyReserveTargetMonths:
      user?.emergencyReserveTargetMonths ?? DEFAULT_EMERGENCY_RESERVE_TARGET_MONTHS,
    emergencyReserveMarginPercent:
      user?.emergencyReserveMarginPercent ?? DEFAULT_EMERGENCY_RESERVE_MARGIN_PERCENT,
    accentColor: user?.accentColor ?? null,
    birthDate: user?.birthDate ? dateKeyFromDate(user.birthDate) : null,
    retirementAge: user?.retirementAge ?? DEFAULT_RETIREMENT_AGE,
    plannedMonthlyContribution: user?.plannedMonthlyContribution ?? 0,
    plannedReserveContribution: user?.plannedReserveContribution ?? 0,
    desiredMonthlyIncome: user?.desiredMonthlyIncome ?? 0,
    realReturnRatePercent: user?.realReturnRatePercent ?? DEFAULT_REAL_RETURN_RATE * 100,
    withdrawalRatePercent: user?.withdrawalRatePercent ?? DEFAULT_WITHDRAWAL_RATE * 100,
    targetCoastAge: user?.targetCoastAge ?? null,
  };
}

export async function getUserPreferences(usuarioId: string): Promise<UserPreferences> {
  const user = await prisma.usuario.findUnique({
    where: { id: usuarioId },
    select: PREFERENCES_SELECT,
  });

  return mapPreferences(user);
}

function validateFinancialPeriodStartDay(startDay: number) {
  if (!Number.isInteger(startDay) || startDay < 1 || startDay > 31) {
    throw new Error("financialPeriodStartDay must be between 1 and 31");
  }
}

function validateEmergencyReserveTargetMonths(months: number) {
  if (
    !Number.isInteger(months) ||
    months < MIN_EMERGENCY_RESERVE_TARGET_MONTHS ||
    months > MAX_EMERGENCY_RESERVE_TARGET_MONTHS
  ) {
    throw new Error(
      `emergencyReserveTargetMonths must be between ${MIN_EMERGENCY_RESERVE_TARGET_MONTHS} and ${MAX_EMERGENCY_RESERVE_TARGET_MONTHS}`
    );
  }
}

function validateEmergencyReserveMarginPercent(percent: number) {
  if (
    !Number.isInteger(percent) ||
    percent < MIN_EMERGENCY_RESERVE_MARGIN_PERCENT ||
    percent > MAX_EMERGENCY_RESERVE_MARGIN_PERCENT
  ) {
    throw new Error(
      `emergencyReserveMarginPercent must be between ${MIN_EMERGENCY_RESERVE_MARGIN_PERCENT} and ${MAX_EMERGENCY_RESERVE_MARGIN_PERCENT}`
    );
  }
}

function validateAccentColor(color: string | null) {
  if (color === null) return;
  if (!ACCENT_HEX.test(color)) {
    throw new Error("accentColor must be a hex color in the form #RRGGBB");
  }
}

function validateBirthDate(value: string | null) {
  if (value === null) return;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new Error("birthDate must be YYYY-MM-DD");
  }
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    throw new Error("birthDate must be a valid date");
  }
  const today = new Date();
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  if (value > todayKey) {
    throw new Error("birthDate cannot be in the future");
  }
  if (year < 1900) {
    throw new Error("birthDate is too far in the past");
  }
}

function validateRetirementAge(age: number) {
  if (!Number.isInteger(age) || age < 18 || age > 120) {
    throw new Error("retirementAge must be between 18 and 120");
  }
}

function validateNonNegativeMoney(value: number, field: string) {
  if (!Number.isFinite(value) || value < 0) {
    throw new Error(`${field} must be a non-negative number`);
  }
}

function validateRatePercent(value: number, field: string, { minExclusive = false } = {}) {
  if (!Number.isFinite(value) || value < 0 || value > 20) {
    throw new Error(`${field} must be between 0 and 20`);
  }
  if (minExclusive && value <= 0) {
    throw new Error(`${field} must be greater than 0`);
  }
}

function validateTargetCoastAge(age: number | null, retirementAge?: number) {
  if (age === null) return;
  if (!Number.isInteger(age) || age < 18 || age > 120) {
    throw new Error("targetCoastAge must be between 18 and 120");
  }
  if (retirementAge !== undefined && age >= retirementAge) {
    throw new Error("targetCoastAge must be less than retirementAge");
  }
}

export async function updateUserFinancialPeriodStartDay(usuarioId: string, startDay: number) {
  validateFinancialPeriodStartDay(startDay);

  return prisma.usuario.update({
    where: { id: usuarioId },
    data: { financialPeriodStartDay: startDay },
    select: { id: true, ...PREFERENCES_SELECT },
  });
}

export async function updateUserPreferences(
  usuarioId: string,
  input: {
    financialPeriodStartDay?: number;
    emergencyReserveTargetMonths?: number;
    emergencyReserveMarginPercent?: number;
    accentColor?: string | null;
    birthDate?: string | null;
    retirementAge?: number;
    plannedMonthlyContribution?: number;
    plannedReserveContribution?: number;
    desiredMonthlyIncome?: number;
    realReturnRatePercent?: number;
    withdrawalRatePercent?: number;
    targetCoastAge?: number | null;
  }
) {
  const data: {
    financialPeriodStartDay?: number;
    emergencyReserveTargetMonths?: number;
    emergencyReserveMarginPercent?: number;
    accentColor?: string | null;
    birthDate?: Date | null;
    retirementAge?: number;
    plannedMonthlyContribution?: number;
    plannedReserveContribution?: number;
    desiredMonthlyIncome?: number;
    realReturnRatePercent?: number;
    withdrawalRatePercent?: number;
    targetCoastAge?: number | null;
  } = {};

  if (input.financialPeriodStartDay !== undefined) {
    validateFinancialPeriodStartDay(input.financialPeriodStartDay);
    data.financialPeriodStartDay = input.financialPeriodStartDay;
  }

  if (input.emergencyReserveTargetMonths !== undefined) {
    validateEmergencyReserveTargetMonths(input.emergencyReserveTargetMonths);
    data.emergencyReserveTargetMonths = input.emergencyReserveTargetMonths;
  }

  if (input.emergencyReserveMarginPercent !== undefined) {
    validateEmergencyReserveMarginPercent(input.emergencyReserveMarginPercent);
    data.emergencyReserveMarginPercent = input.emergencyReserveMarginPercent;
  }

  if (input.accentColor !== undefined) {
    validateAccentColor(input.accentColor);
    data.accentColor = input.accentColor === null ? null : input.accentColor.toUpperCase();
  }

  if (input.birthDate !== undefined) {
    validateBirthDate(input.birthDate);
    data.birthDate = input.birthDate ? new Date(`${input.birthDate}T00:00:00.000Z`) : null;
  }

  if (input.retirementAge !== undefined) {
    validateRetirementAge(input.retirementAge);
    data.retirementAge = input.retirementAge;
  }

  if (input.plannedMonthlyContribution !== undefined) {
    validateNonNegativeMoney(input.plannedMonthlyContribution, "plannedMonthlyContribution");
    data.plannedMonthlyContribution = input.plannedMonthlyContribution;
  }

  if (input.plannedReserveContribution !== undefined) {
    validateNonNegativeMoney(input.plannedReserveContribution, "plannedReserveContribution");
    data.plannedReserveContribution = input.plannedReserveContribution;
  }

  if (input.desiredMonthlyIncome !== undefined) {
    validateNonNegativeMoney(input.desiredMonthlyIncome, "desiredMonthlyIncome");
    data.desiredMonthlyIncome = input.desiredMonthlyIncome;
  }

  if (input.realReturnRatePercent !== undefined) {
    validateRatePercent(input.realReturnRatePercent, "realReturnRatePercent");
    data.realReturnRatePercent = input.realReturnRatePercent;
  }

  if (input.withdrawalRatePercent !== undefined) {
    validateRatePercent(input.withdrawalRatePercent, "withdrawalRatePercent", { minExclusive: true });
    data.withdrawalRatePercent = input.withdrawalRatePercent;
  }

  if (input.targetCoastAge !== undefined) {
    validateTargetCoastAge(input.targetCoastAge, input.retirementAge);
    data.targetCoastAge = input.targetCoastAge;
  }

  if (Object.keys(data).length === 0) {
    throw new Error("No preferences to update");
  }

  const updated = await prisma.usuario.update({
    where: { id: usuarioId },
    data,
    select: PREFERENCES_SELECT,
  });

  return mapPreferences(updated);
}
