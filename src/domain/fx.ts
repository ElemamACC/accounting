function roundHalfUp(value: number): number {
  return Math.sign(value) * Math.floor(Math.abs(value) + 0.5);
}

export interface PartialSettlementInput {
  originalForeignUnits: number;
  settledForeignUnits: number;
  carryingRateMinorPerForeignUnit: number;
  settlementRateMinorPerForeignUnit: number;
}

export interface PartialSettlementResult {
  settledCarryingAmountMinor: number;
  settlementCashMinor: number;
  realizedGainOrLossMinor: number;
  remainingForeignUnits: number;
  remainingCarryingAmountMinor: number;
}

export function settleForeignCurrencyPart(
  input: PartialSettlementInput
): PartialSettlementResult {
  if (
    Object.values(input).some((value) => !Number.isSafeInteger(value) || value < 0) ||
    input.settledForeignUnits > input.originalForeignUnits
  ) {
    throw new RangeError('Foreign currency settlement inputs must be valid integers.');
  }
  const settledCarryingAmountMinor = roundHalfUp(
    input.settledForeignUnits * input.carryingRateMinorPerForeignUnit
  );
  const settlementCashMinor = roundHalfUp(
    input.settledForeignUnits * input.settlementRateMinorPerForeignUnit
  );
  const remainingForeignUnits =
    input.originalForeignUnits - input.settledForeignUnits;
  return {
    settledCarryingAmountMinor,
    settlementCashMinor,
    realizedGainOrLossMinor:
      settledCarryingAmountMinor - settlementCashMinor,
    remainingForeignUnits,
    remainingCarryingAmountMinor: roundHalfUp(
      remainingForeignUnits * input.carryingRateMinorPerForeignUnit
    )
  };
}

export function remeasureForeignBalance(
  foreignUnits: number,
  carryingRateMinorPerForeignUnit: number,
  closingRateMinorPerForeignUnit: number
): { closingCarryingAmountMinor: number; gainOrLossMinor: number } {
  if (
    [foreignUnits, carryingRateMinorPerForeignUnit, closingRateMinorPerForeignUnit]
      .some((value) => !Number.isSafeInteger(value) || value < 0)
  ) {
    throw new RangeError('Foreign currency remeasurement inputs must be non-negative integers.');
  }
  const oldAmount = foreignUnits * carryingRateMinorPerForeignUnit;
  const closingCarryingAmountMinor = roundHalfUp(
    foreignUnits * closingRateMinorPerForeignUnit
  );
  return {
    closingCarryingAmountMinor,
    gainOrLossMinor: oldAmount - closingCarryingAmountMinor
  };
}
