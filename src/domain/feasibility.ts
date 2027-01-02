import {checkedMinor,mulDivHalfAway} from './money.js';
export interface FeasibilityScenario {
  name: string;
  units: number;
}

export interface FeasibilityInput {
  initialEquipmentMinor: number;
  installationMinor: number;
  initialWorkingCapitalMinor: number;
  workingCapitalRecoveryYear: number;
  years: number;
  annualUnits: number;
  sellingPriceMinor: number;
  variableCostPerUnitMinor: number;
  annualFixedCashCostsMinor: number;
  annualDepreciationMinor: number;
  salvageValueMinor?: number;
  taxRatePercent: number;
  scenarios: FeasibilityScenario[];
}

export interface FeasibilityScenarioResult {
  name: string;
  units: number;
  revenueMinor: number;
  annualOperatingCashFlowMinor: number;
  annualCashFlowsMinor: number[];
}

export interface FeasibilityEstimate {
  initialInvestmentMinor: number;
  scenarios: FeasibilityScenarioResult[];
}

function validateInput(input: FeasibilityInput): void {
  const integers = [
    input.initialEquipmentMinor,
    input.installationMinor,
    input.initialWorkingCapitalMinor,
    input.workingCapitalRecoveryYear,
    input.years,
    input.annualUnits,
    input.sellingPriceMinor,
    input.variableCostPerUnitMinor,
    input.annualFixedCashCostsMinor,
    input.annualDepreciationMinor,
    input.taxRatePercent
  ];
  if (integers.some((value) => !Number.isSafeInteger(value) || value < 0)) {
    throw new RangeError('Feasibility inputs must be non-negative integers.');
  }
  if (
    input.years === 0 ||
    input.workingCapitalRecoveryYear === 0 ||
    input.workingCapitalRecoveryYear > input.years ||
    input.taxRatePercent > 100 ||
    input.scenarios.length === 0 ||
    input.scenarios.some(
      (scenario) =>
        !scenario.name ||
        !Number.isSafeInteger(scenario.units) ||
        scenario.units < 0
    )
  ) {
    throw new RangeError('Feasibility scenario or project duration is invalid.');
  }
}

export function estimateFeasibility(
  input: FeasibilityInput
): FeasibilityEstimate {
  validateInput(input);
  const initialInvestmentMinor =
    input.initialEquipmentMinor +
    input.installationMinor +
    input.initialWorkingCapitalMinor;
  return {
    initialInvestmentMinor,
    scenarios: input.scenarios.map((scenario) => {
      const revenueMinor = checkedMinor(BigInt(scenario.units) * BigInt(input.sellingPriceMinor));
      const operatingProfitBeforeTaxMinor =
        revenueMinor -
        checkedMinor(BigInt(scenario.units) * BigInt(input.variableCostPerUnitMinor)) -
        input.annualFixedCashCostsMinor -
        input.annualDepreciationMinor;
      const taxMinor = mulDivHalfAway(Math.max(0,operatingProfitBeforeTaxMinor),input.taxRatePercent,100);
      const annualOperatingCashFlowMinor =
        operatingProfitBeforeTaxMinor - taxMinor + input.annualDepreciationMinor;
      const annualCashFlowsMinor = Array.from(
        { length: input.years },
        (_, index) =>
          annualOperatingCashFlowMinor +
          (index + 1 === input.workingCapitalRecoveryYear
            ? input.initialWorkingCapitalMinor : 0) + (index + 1 === input.years ? (input.salvageValueMinor ?? 0) : 0)
      );
      return {
        name: scenario.name,
        units: scenario.units,
        revenueMinor,
        annualOperatingCashFlowMinor,
        annualCashFlowsMinor
      };
    })
  };
}