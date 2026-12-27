export interface LetterOfCreditCostInput {
  goodsMinor: number;
  freightMinor: number;
  insuranceMinor: number;
  customsDutiesMinor: number;
  directlyAttributableFeesMinor: number;
  financingCostsMinor: number;
  correctionFeesMinor: number;
  units: number;
}

export interface LetterOfCreditCost {
  inventoryCostMinor: number;
  unitCostMinor: number;
  periodExpenseMinor: number;
  cashMarginRestrictedAssetMinor: number;
}

export function calculateLetterOfCreditCost(
  input: LetterOfCreditCostInput,
  cashMarginRestrictedAssetMinor = 0
): LetterOfCreditCost {
  const amounts = [
    input.goodsMinor,
    input.freightMinor,
    input.insuranceMinor,
    input.customsDutiesMinor,
    input.directlyAttributableFeesMinor,
    input.financingCostsMinor,
    input.correctionFeesMinor,
    input.units,
    cashMarginRestrictedAssetMinor
  ];
  if (
    amounts.some((amount) => !Number.isSafeInteger(amount) || amount < 0) ||
    input.units === 0
  ) {
    throw new RangeError('LC costs, units, and restricted margin must be valid integers.');
  }
  const inventoryCostMinor =
    input.goodsMinor +
    input.freightMinor +
    input.insuranceMinor +
    input.customsDutiesMinor +
    input.directlyAttributableFeesMinor;
  return {
    inventoryCostMinor,
    unitCostMinor: Math.floor(inventoryCostMinor / input.units + 0.5),
    periodExpenseMinor: input.financingCostsMinor + input.correctionFeesMinor,
    cashMarginRestrictedAssetMinor
  };
}

export function calculateLetterOfCreditCashSettlement(
  inventoryCostMinor: number,
  cashMarginMinor: number
): number {
  if (
    ![inventoryCostMinor, cashMarginMinor].every(Number.isSafeInteger) ||
    inventoryCostMinor < 0 ||
    cashMarginMinor < 0 ||
    cashMarginMinor > inventoryCostMinor
  ) {
    throw new RangeError('LC settlement amounts must be valid non-negative integers.');
  }
  return inventoryCostMinor - cashMarginMinor;
}
