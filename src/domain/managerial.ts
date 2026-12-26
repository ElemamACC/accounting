export interface BreakEvenInput {
  fixedCostsMinor: number;
  sellingPriceMinor: number;
  variableCostPerUnitMinor: number;
}

export interface BreakEvenResult {
  contributionPerUnitMinor: number;
  breakEvenUnits: number;
  breakEvenRevenueMinor: number;
}

export function calculateBreakEven(input: BreakEvenInput): BreakEvenResult {
  if (
    !Number.isSafeInteger(input.fixedCostsMinor) ||
    input.fixedCostsMinor < 0 ||
    !Number.isSafeInteger(input.sellingPriceMinor) ||
    !Number.isSafeInteger(input.variableCostPerUnitMinor) ||
    input.sellingPriceMinor <= input.variableCostPerUnitMinor ||
    input.variableCostPerUnitMinor < 0
  ) {
    throw new RangeError('Break-even inputs must be valid non-negative minor units.');
  }

  const contributionPerUnitMinor =
    input.sellingPriceMinor - input.variableCostPerUnitMinor;
  const breakEvenUnits = Math.ceil(
    input.fixedCostsMinor / contributionPerUnitMinor
  );
  return {
    contributionPerUnitMinor,
    breakEvenUnits,
    breakEvenRevenueMinor: breakEvenUnits * input.sellingPriceMinor
  };
}

export interface MakeOrBuyInput {
  units: number;
  variableManufacturingCostPerUnitMinor: number;
  avoidableFixedManufacturingCostsMinor: number;
  purchasePricePerUnitMinor: number;
}

export interface MakeOrBuyResult {
  makeCostMinor: number;
  buyCostMinor: number;
  preferred: 'make' | 'buy' | 'indifferent';
  savingsMinor: number;
}

export function compareMakeOrBuy(input: MakeOrBuyInput): MakeOrBuyResult {
  const values = Object.values(input);
  if (
    values.some((value) => !Number.isSafeInteger(value) || value < 0) ||
    input.units <= 0
  ) {
    throw new RangeError('Make-or-buy inputs must be non-negative integers.');
  }

  const makeCostMinor =
    input.units * input.variableManufacturingCostPerUnitMinor +
    input.avoidableFixedManufacturingCostsMinor;
  const buyCostMinor = input.units * input.purchasePricePerUnitMinor;
  return {
    makeCostMinor,
    buyCostMinor,
    preferred:
      makeCostMinor < buyCostMinor
        ? 'make'
        : makeCostMinor > buyCostMinor
          ? 'buy'
          : 'indifferent',
    savingsMinor: Math.abs(makeCostMinor - buyCostMinor)
  };
}

export interface MaterialVarianceInput {
  standardQuantity: number;
  standardPriceMinor: number;
  actualQuantity: number;
  actualPriceMinor: number;
}

export interface MaterialVarianceResult {
  priceVarianceMinor: number;
  quantityVarianceMinor: number;
  priceFavorable: boolean;
  quantityFavorable: boolean;
}

export function calculateMaterialVariances(
  input: MaterialVarianceInput
): MaterialVarianceResult {
  if (
    Object.values(input).some((value) => !Number.isSafeInteger(value) || value < 0)
  ) {
    throw new RangeError('Material variance inputs must be non-negative integers.');
  }

  const priceVarianceMinor =
    (input.actualPriceMinor - input.standardPriceMinor) * input.actualQuantity;
  const quantityVarianceMinor =
    (input.actualQuantity - input.standardQuantity) * input.standardPriceMinor;
  return {
    priceVarianceMinor,
    quantityVarianceMinor,
    priceFavorable: priceVarianceMinor < 0,
    quantityFavorable: quantityVarianceMinor < 0
  };
}
