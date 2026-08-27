import { prisma } from "../../infrastructure/prisma/client.js";
import {
  formatPeriodLabel,
  getFinancialPeriodRange,
  getPeriodPaymentKey,
  type DateRange,
} from "../finance/financial-period.js";

export const DEFAULT_EMERGENCY_RESERVE_TARGET_MONTHS = 3;
export const MIN_EMERGENCY_RESERVE_TARGET_MONTHS = 1;
export const MAX_EMERGENCY_RESERVE_TARGET_MONTHS = 36;

/** Margem padrão sobre gastos fixos para cobrir variação (avulsos, imprevistos). */
export const DEFAULT_EMERGENCY_RESERVE_MARGIN_PERCENT = 20;
export const MIN_EMERGENCY_RESERVE_MARGIN_PERCENT = 0;
export const MAX_EMERGENCY_RESERVE_MARGIN_PERCENT = 100;

export type UserPreferences = {
  financialPeriodStartDay: number;
  emergencyReserveTargetMonths: number;
  emergencyReserveMarginPercent: number;
  accentColor: string | null;
};

const ACCENT_HEX = /^#([0-9a-fA-F]{6})$/;

export function computeEmergencyReserveTarget(params: {
  fixedProjected: number;
  emergencyReserveContribution?: number;
  months: number;
  marginPercent: number;
}) {
  const essentialFixed = Math.max(
    0,
    params.fixedProjected - Math.max(0, params.emergencyReserveContribution ?? 0)
  );
  const monthlyBaseline = essentialFixed * (1 + Math.max(0, params.marginPercent) / 100);
  const targetAmount = Math.max(0, monthlyBaseline * params.months);

  return {
    essentialFixed,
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

export async function getUserPreferences(usuarioId: string): Promise<UserPreferences> {
  const user = await prisma.usuario.findUnique({
    where: { id: usuarioId },
    select: {
      financialPeriodStartDay: true,
      emergencyReserveTargetMonths: true,
      emergencyReserveMarginPercent: true,
      accentColor: true,
    },
  });

  return {
    financialPeriodStartDay: user?.financialPeriodStartDay ?? 1,
    emergencyReserveTargetMonths:
      user?.emergencyReserveTargetMonths ?? DEFAULT_EMERGENCY_RESERVE_TARGET_MONTHS,
    emergencyReserveMarginPercent:
      user?.emergencyReserveMarginPercent ?? DEFAULT_EMERGENCY_RESERVE_MARGIN_PERCENT,
    accentColor: user?.accentColor ?? null,
  };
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

export async function updateUserFinancialPeriodStartDay(usuarioId: string, startDay: number) {
  validateFinancialPeriodStartDay(startDay);

  return prisma.usuario.update({
    where: { id: usuarioId },
    data: { financialPeriodStartDay: startDay },
    select: {
      id: true,
      financialPeriodStartDay: true,
      emergencyReserveTargetMonths: true,
      emergencyReserveMarginPercent: true,
      accentColor: true,
    },
  });
}

export async function updateUserPreferences(
  usuarioId: string,
  input: {
    financialPeriodStartDay?: number;
    emergencyReserveTargetMonths?: number;
    emergencyReserveMarginPercent?: number;
    accentColor?: string | null;
  }
) {
  const data: {
    financialPeriodStartDay?: number;
    emergencyReserveTargetMonths?: number;
    emergencyReserveMarginPercent?: number;
    accentColor?: string | null;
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

  if (Object.keys(data).length === 0) {
    throw new Error("No preferences to update");
  }

  return prisma.usuario.update({
    where: { id: usuarioId },
    data,
    select: {
      id: true,
      financialPeriodStartDay: true,
      emergencyReserveTargetMonths: true,
      emergencyReserveMarginPercent: true,
      accentColor: true,
    },
  });
}
