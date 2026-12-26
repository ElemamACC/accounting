export interface RatioInputs {
  currentAssetsMinor: number;
  inventoryMinor: number;
  currentLiabilitiesMinor: number;
  totalLiabilitiesMinor: number;
  equityMinor: number;
  revenueMinor: number;
  costOfSalesMinor: number;
  netProfitMinor: number;
  totalAssetsMinor: number;
}

export interface FinancialRatios {
  currentRatio: number | null;
  quickRatio: number | null;
  debtToEquity: number | null;
  grossMarginPercent: number | null;
  netMarginPercent: number | null;
  returnOnAssetsPercent: number | null;
}

function percentage(numerator: number, denominator: number): number | null {
  if (denominator === 0) return null;
  return Math.round((numerator / denominator) * 10_000) / 100;
}

function validate(inputs: RatioInputs): void {
  if (Object.values(inputs).some((value) => !Number.isSafeInteger(value))) {
    throw new RangeError('Ratio inputs must be safe integer minor units.');
  }
}

export function calculateFinancialRatios(
  inputs: RatioInputs
): FinancialRatios {
  validate(inputs);
  return {
    currentRatio:
      inputs.currentLiabilitiesMinor === 0
        ? null
        : inputs.currentAssetsMinor / inputs.currentLiabilitiesMinor,
    quickRatio:
      inputs.currentLiabilitiesMinor === 0
        ? null
        : (inputs.currentAssetsMinor - inputs.inventoryMinor) /
          inputs.currentLiabilitiesMinor,
    debtToEquity:
      inputs.equityMinor === 0
        ? null
        : inputs.totalLiabilitiesMinor / inputs.equityMinor,
    grossMarginPercent: percentage(
      inputs.revenueMinor - inputs.costOfSalesMinor,
      inputs.revenueMinor
    ),
    netMarginPercent: percentage(inputs.netProfitMinor, inputs.revenueMinor),
    returnOnAssetsPercent: percentage(
      inputs.netProfitMinor,
      inputs.totalAssetsMinor
    )
  };
}

export interface HorizontalAnalysis {
  varianceMinor: number;
  variancePercent: number | null;
}

export function calculateHorizontalAnalysis(
  priorMinor: number,
  currentMinor: number
): HorizontalAnalysis {
  if (![priorMinor, currentMinor].every(Number.isSafeInteger)) {
    throw new RangeError('Analysis inputs must be safe integer minor units.');
  }
  const varianceMinor = currentMinor - priorMinor;
  return {
    varianceMinor,
    variancePercent:
      priorMinor === 0
        ? null
        : Math.round((varianceMinor / Math.abs(priorMinor)) * 10_000) / 100
  };
}

export function calculateVerticalAnalysis(
  lineMinor: number,
  baseMinor: number
): number | null {
  if (![lineMinor, baseMinor].every(Number.isSafeInteger)) {
    throw new RangeError('Analysis inputs must be safe integer minor units.');
  }
  return percentage(lineMinor, baseMinor);
}
