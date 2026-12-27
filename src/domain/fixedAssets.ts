export interface DepreciableAsset {
  costMinor: number;
  residualValueMinor: number;
  usefulLifeYears: number;
}

function assertAsset(asset: DepreciableAsset): void {
  if (
    !Number.isSafeInteger(asset.costMinor) ||
    !Number.isSafeInteger(asset.residualValueMinor) ||
    !Number.isSafeInteger(asset.usefulLifeYears) ||
    asset.costMinor < 0 ||
    asset.residualValueMinor < 0 ||
    asset.residualValueMinor > asset.costMinor ||
    asset.usefulLifeYears < 1
  ) {
    throw new RangeError('Asset cost, residual value, and life must be valid integers.');
  }
}

function roundHalfUp(value: number): number {
  return Math.sign(value) * Math.floor(Math.abs(value) + 0.5);
}

export function straightLineSchedule(asset: DepreciableAsset): number[] {
  assertAsset(asset);
  const depreciableAmount = asset.costMinor - asset.residualValueMinor;
  const annualAmount = roundHalfUp(depreciableAmount / asset.usefulLifeYears);
  const schedule: number[] = [];
  let accumulated = 0;
  for (let year = 1; year <= asset.usefulLifeYears; year += 1) {
    const remaining = depreciableAmount - accumulated;
    const expense =
      year === asset.usefulLifeYears
        ? remaining
        : Math.min(annualAmount, remaining);
    schedule.push(expense);
    accumulated += expense;
  }
  return schedule;
}

export function doubleDecliningBalanceSchedule(
  asset: DepreciableAsset
): number[] {
  assertAsset(asset);
  const rate = 2 / asset.usefulLifeYears;
  const schedule: number[] = [];
  let carryingAmount = asset.costMinor;
  for (let year = 1; year <= asset.usefulLifeYears; year += 1) {
    const remaining = carryingAmount - asset.residualValueMinor;
    const expense =
      year === asset.usefulLifeYears
        ? remaining
        : Math.min(remaining, roundHalfUp(carryingAmount * rate));
    schedule.push(expense);
    carryingAmount -= expense;
  }
  return schedule;
}

export interface ImpairmentResult {
  recoverableAmountMinor: number;
  impairmentLossMinor: number;
  carryingAmountAfterImpairmentMinor: number;
}

export function assessImpairment(
  carryingAmountMinor: number,
  valueInUseMinor: number,
  fairValueLessCostsMinor: number
): ImpairmentResult {
  const values = [carryingAmountMinor, valueInUseMinor, fairValueLessCostsMinor];
  if (values.some((value) => !Number.isSafeInteger(value) || value < 0)) {
    throw new RangeError('Impairment amounts must be non-negative minor units.');
  }
  const recoverableAmountMinor = Math.max(valueInUseMinor, fairValueLessCostsMinor);
  const impairmentLossMinor = Math.max(
    0,
    carryingAmountMinor - recoverableAmountMinor
  );
  return {
    recoverableAmountMinor,
    impairmentLossMinor,
    carryingAmountAfterImpairmentMinor: carryingAmountMinor - impairmentLossMinor
  };
}

export function calculateDisposalResult(
  proceedsMinor: number,
  carryingAmountMinor: number
): { gainOrLossMinor: number } {
  if (
    ![proceedsMinor, carryingAmountMinor].every(Number.isSafeInteger) ||
    proceedsMinor < 0 ||
    carryingAmountMinor < 0
  ) {
    throw new RangeError('Disposal amounts must be non-negative minor units.');
  }
  return { gainOrLossMinor: proceedsMinor - carryingAmountMinor };
}
