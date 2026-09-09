export { ageFromBirthDate, dateKeyFromDate } from "./age.js";
export {
  fetchMinimumWage,
  clearMinimumWageCache,
  FALLBACK_MINIMUM_WAGE,
  type MinimumWageQuote,
} from "./minimum-wage.js";
export {
  fetchSelic,
  clearSelicCache,
  FALLBACK_SELIC_PERCENT,
  type SelicQuote,
} from "./selic.js";
export {
  DEFAULT_REAL_RETURN_RATE,
  DEFAULT_RETIREMENT_AGE,
  DEFAULT_WITHDRAWAL_RATE,
  canCoast,
  futureValue,
  growYear,
  contributingMonthsInYear,
  projectCoastFire,
  requiredAnnualContribution,
  requiredCoastWealth,
  scenarioRates,
  simulateCoastFire,
  targetWealth,
  projectedMonthlyIncome,
  type CoastFireSimulation,
  type SimulateCoastFireInput,
} from "./coast-fire.js";
