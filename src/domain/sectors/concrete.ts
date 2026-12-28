export interface ConcreteBaseCase {
  cubicMeters: number;
  rawMaterialsPerM3Minor: number;
  plantOverheadPerM3Minor: number;
  deliveryCostPerM3Minor: number;
  sellingPricePerM3Minor: number;
}

export const CONCRETE_BASE_CASE: ConcreteBaseCase = {
  cubicMeters: 100,
  rawMaterialsPerM3Minor: 270_000,
  plantOverheadPerM3Minor: 68_000,
  deliveryCostPerM3Minor: 27_000,
  sellingPricePerM3Minor: 500_000
};

export interface ConcreteOutcome {
  unitProductionCostMinor: number;
  totalProductionCostMinor: number;
  totalDeliveryExpenseMinor: number;
  totalRevenueMinor: number;
  grossProfitMinor: number;
  netOperatingProfitMinor: number;
}

function assertNonNegativeInt(value: number, field: string): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`${field} must be a non-negative safe integer`);
  }
}

export function calculateConcreteOutcome(input: ConcreteBaseCase): ConcreteOutcome {
  for (const [field, value] of Object.entries(input)) {
    assertNonNegativeInt(value, field);
  }
  if (input.cubicMeters <= 0) {
    throw new RangeError('cubicMeters must be greater than zero');
  }

  const unitProductionCostMinor =
    input.rawMaterialsPerM3Minor + input.plantOverheadPerM3Minor;
  const totalProductionCostMinor = unitProductionCostMinor * input.cubicMeters;
  const totalDeliveryExpenseMinor = input.deliveryCostPerM3Minor * input.cubicMeters;
  const totalRevenueMinor = input.sellingPricePerM3Minor * input.cubicMeters;
  const grossProfitMinor = totalRevenueMinor - totalProductionCostMinor;
  const netOperatingProfitMinor = grossProfitMinor - totalDeliveryExpenseMinor;

  return {
    unitProductionCostMinor,
    totalProductionCostMinor,
    totalDeliveryExpenseMinor,
    totalRevenueMinor,
    grossProfitMinor,
    netOperatingProfitMinor
  };
}