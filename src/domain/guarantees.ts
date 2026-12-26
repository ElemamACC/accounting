function roundHalfUp(value: number): number {
  return Math.sign(value) * Math.floor(Math.abs(value) + 0.5);
}

export interface GuaranteeInput {
  faceValueMinor: number;
  cashMarginPercentBps: number;
  annualCommissionPercentBps: number;
  termMonths: number;
}

export interface GuaranteeCost {
  restrictedCashMarginMinor: number;
  annualCommissionMinor: number;
  monthlyCommissionMinor: number;
}

export function calculateGuaranteeCost(
  input: GuaranteeInput
): GuaranteeCost {
  if (
    Object.values(input).some((value) => !Number.isSafeInteger(value) || value < 0) ||
    input.cashMarginPercentBps > 10_000 ||
    input.termMonths === 0
  ) {
    throw new RangeError('Guarantee value, rates, and term must be valid integers.');
  }
  const restrictedCashMarginMinor = roundHalfUp(
    (input.faceValueMinor * input.cashMarginPercentBps) / 10_000
  );
  const annualCommissionMinor = roundHalfUp(
    (input.faceValueMinor * input.annualCommissionPercentBps) / 10_000
  );
  return {
    restrictedCashMarginMinor,
    annualCommissionMinor,
    monthlyCommissionMinor: roundHalfUp(annualCommissionMinor / 12)
  };
}

export interface GuaranteeClaimAssessment {
  provisionRequired: boolean;
  provisionMinor: number;
}

export function assessGuaranteeClaim(
  probabilityOfOutflow: 'remote' | 'possible' | 'probable',
  bestEstimateMinor: number
): GuaranteeClaimAssessment {
  if (!Number.isSafeInteger(bestEstimateMinor) || bestEstimateMinor < 0) {
    throw new RangeError('Guarantee claim estimate must be non-negative.');
  }
  const provisionRequired = probabilityOfOutflow === 'probable';
  return {
    provisionRequired,
    provisionMinor: provisionRequired ? bestEstimateMinor : 0
  };
}
