function roundHalfUp(value: number): number {
  return Math.sign(value) * Math.floor(Math.abs(value) + 0.5);
}

export interface LeaseInput {
  annualPaymentMinor: number;
  annualDiscountRateBps: number;
  termYears: number;
  paymentsAtBeginning?: boolean;
}

export interface LeaseMeasurement {
  initialLeaseLiabilityMinor: number;
  rightOfUseAssetMinor: number;
}

export function measureLease(input: LeaseInput): LeaseMeasurement {
  if (
    !Number.isSafeInteger(input.annualPaymentMinor) ||
    !Number.isSafeInteger(input.annualDiscountRateBps) ||
    !Number.isSafeInteger(input.termYears) ||
    input.annualPaymentMinor < 0 ||
    input.annualDiscountRateBps < 0 ||
    input.termYears < 1
  ) {
    throw new RangeError('Lease inputs must be valid non-negative integers.');
  }
  const rate = input.annualDiscountRateBps / 10_000;
  let liability = 0;
  for (let year = 1; year <= input.termYears; year += 1) {
    const period = input.paymentsAtBeginning ? year - 1 : year;
    liability += input.annualPaymentMinor / (1 + rate) ** period;
  }
  const initialLeaseLiabilityMinor = roundHalfUp(liability);
  return {
    initialLeaseLiabilityMinor,
    rightOfUseAssetMinor: initialLeaseLiabilityMinor
  };
}

export interface LeasePeriod {
  openingLiabilityMinor: number;
  interestExpenseMinor: number;
  paymentMinor: number;
  principalReductionMinor: number;
  closingLiabilityMinor: number;
}

export function buildLeaseLiabilitySchedule(
  measurement: LeaseMeasurement,
  annualPaymentMinor: number,
  annualDiscountRateBps: number,
  termYears: number
): LeasePeriod[] {
  if (
    !Number.isSafeInteger(measurement.initialLeaseLiabilityMinor) ||
    !Number.isSafeInteger(annualPaymentMinor) ||
    !Number.isSafeInteger(annualDiscountRateBps) ||
    !Number.isSafeInteger(termYears) ||
    measurement.initialLeaseLiabilityMinor < 0 ||
    annualPaymentMinor < 0 ||
    annualDiscountRateBps < 0 ||
    termYears < 1
  ) {
    throw new RangeError('Lease schedule inputs must be valid integers.');
  }

  const schedule: LeasePeriod[] = [];
  let liability = measurement.initialLeaseLiabilityMinor;
  const rate = annualDiscountRateBps / 10_000;
  for (let year = 1; year <= termYears; year += 1) {
    const openingLiabilityMinor = liability;
    const interestExpenseMinor = roundHalfUp(openingLiabilityMinor * rate);
    const paymentMinor = annualPaymentMinor;
    const principalReductionMinor = Math.min(
      openingLiabilityMinor + interestExpenseMinor,
      paymentMinor
    );
    liability = openingLiabilityMinor + interestExpenseMinor - principalReductionMinor;
    if (year === termYears && liability > 0) {
      schedule.push({
        openingLiabilityMinor,
        interestExpenseMinor,
        paymentMinor: paymentMinor + liability,
        principalReductionMinor: principalReductionMinor + liability,
        closingLiabilityMinor: 0
      });
    } else {
      schedule.push({
        openingLiabilityMinor,
        interestExpenseMinor,
        paymentMinor,
        principalReductionMinor,
        closingLiabilityMinor: liability
      });
    }
  }
  return schedule;
}
