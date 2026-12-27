function roundHalfUp(value: number): number {
  return Math.sign(value) * Math.floor(Math.abs(value) + 0.5);
}

export interface OverdraftClassification {
  overdraftLiabilityMinor: number;
  includedInCashAndCashEquivalents: boolean;
}

export function classifyOverdraft(
  overdraftBalanceMinor: number,
  integralToCashManagement: boolean
): OverdraftClassification {
  if (!Number.isSafeInteger(overdraftBalanceMinor) || overdraftBalanceMinor < 0) {
    throw new RangeError('Overdraft balance must be non-negative minor units.');
  }
  return {
    overdraftLiabilityMinor: overdraftBalanceMinor,
    includedInCashAndCashEquivalents: integralToCashManagement
  };
}

export interface DiscountedBillResult {
  discountMinor: number;
  proceedsMinor: number;
  remainsRecognizedWithRecourse: boolean;
  borrowingLiabilityMinor: number;
}

export function discountBill(
  faceValueMinor: number,
  annualDiscountRateBps: number,
  termDays: number,
  hasRecourse: boolean,
  daysBasis = 360
): DiscountedBillResult {
  if (
    ![faceValueMinor, annualDiscountRateBps, termDays, daysBasis].every(
      Number.isSafeInteger
    ) ||
    faceValueMinor < 0 ||
    annualDiscountRateBps < 0 ||
    termDays < 0 ||
    daysBasis <= 0
  ) {
    throw new RangeError('Bill discount inputs must be valid non-negative integers.');
  }
  const discountMinor = roundHalfUp(
    (faceValueMinor * annualDiscountRateBps * termDays) /
      (10_000 * daysBasis)
  );
  return {
    discountMinor,
    proceedsMinor: faceValueMinor - discountMinor,
    remainsRecognizedWithRecourse: hasRecourse,
    borrowingLiabilityMinor: hasRecourse ? faceValueMinor - discountMinor : 0
  };
}
