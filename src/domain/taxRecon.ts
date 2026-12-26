function roundHalfUp(value: number): number {
  return Math.sign(value) * Math.floor(Math.abs(value) + 0.5);
}

export interface TaxableProfitReconciliation {
  accountingProfitMinor: number;
  taxableProfitMinor: number;
  currentTaxMinor: number;
}

export function reconcileTaxableProfit(
  accountingProfitMinor: number,
  permanentAdditionsMinor: number,
  permanentDeductionsMinor: number,
  assumedTaxRateBps: number
): TaxableProfitReconciliation {
  const values = [
    accountingProfitMinor,
    permanentAdditionsMinor,
    permanentDeductionsMinor,
    assumedTaxRateBps
  ];
  if (
    values.some((value) => !Number.isSafeInteger(value) || value < 0) ||
    assumedTaxRateBps > 10_000
  ) {
    throw new RangeError('Tax reconciliation inputs must be non-negative integers.');
  }
  const taxableProfitMinor = Math.max(
    0,
    accountingProfitMinor + permanentAdditionsMinor - permanentDeductionsMinor
  );
  return {
    accountingProfitMinor,
    taxableProfitMinor,
    currentTaxMinor: roundHalfUp(
      (taxableProfitMinor * assumedTaxRateBps) / 10_000
    )
  };
}

export interface DeferredTaxResult {
  temporaryDifferenceMinor: number;
  deferredTaxAssetMinor: number;
  deferredTaxLiabilityMinor: number;
  recognitionAssumption: string;
}

export function calculateDeferredTax(
  carryingAmountMinor: number,
  taxBaseMinor: number,
  assumedTaxRateBps: number,
  probableFutureTaxableProfit: boolean
): DeferredTaxResult {
  if (
    ![carryingAmountMinor, taxBaseMinor, assumedTaxRateBps].every(
      Number.isSafeInteger
    ) ||
    carryingAmountMinor < 0 ||
    taxBaseMinor < 0 ||
    assumedTaxRateBps < 0 ||
    assumedTaxRateBps > 10_000
  ) {
    throw new RangeError('Deferred tax inputs must be valid integers.');
  }
  const temporaryDifferenceMinor = carryingAmountMinor - taxBaseMinor;
  const taxEffect = roundHalfUp(
    (Math.abs(temporaryDifferenceMinor) * assumedTaxRateBps) / 10_000
  );
  return {
    temporaryDifferenceMinor,
    deferredTaxAssetMinor:
      temporaryDifferenceMinor < 0 && probableFutureTaxableProfit ? taxEffect : 0,
    deferredTaxLiabilityMinor:
      temporaryDifferenceMinor > 0 ? taxEffect : 0,
    recognitionAssumption: probableFutureTaxableProfit
      ? 'Training assumption: recognition criteria are assumed met.'
      : 'Training assumption: no probable future taxable profit is available for DTA recognition.'
  };
}

export function estimateZakatTrainingOnly(
  eligibleNetBaseMinor: number,
  assumedRateBps: number
): { estimatedAmountMinor: number; disclaimer: string } {
  if (
    !Number.isSafeInteger(eligibleNetBaseMinor) ||
    !Number.isSafeInteger(assumedRateBps) ||
    eligibleNetBaseMinor < 0 ||
    assumedRateBps < 0 ||
    assumedRateBps > 10_000
  ) {
    throw new RangeError('Training zakat estimate inputs must be valid integers.');
  }
  return {
    estimatedAmountMinor: roundHalfUp(
      (eligibleNetBaseMinor * assumedRateBps) / 10_000
    ),
    disclaimer: 'Training exercise only; not a fatwa or legal/tax advice.'
  };
}
