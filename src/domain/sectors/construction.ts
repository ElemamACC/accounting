export interface ConstructionBaseCase {
  contractMinor: number;
  estimatedTotalCostMinor: number;
  completionPercent: number;
  certifiedMinor: number;
  receivableMinor: number;
  retentionMinor: number;
  customerAdvanceMinor: number;
  advanceRecoveredMinor: number;
  customerCollectionsMinor: number;
  capitalMinor: number;
  equipmentMinor: number;
  materialPurchasesMinor: number;
  materialsUsedMinor: number;
  wagesMinor: number;
  subcontractorCostMinor: number;
  supplierPaymentsMinor: number;
  administrativeExpenseMinor: number;
  depreciationMinor: number;
}

export interface ConstructionOutcome {
  completionPercent: number;
  recognizedRevenueMinor: number;
  estimatedContractProfitMinor: number;
  netContractPositionMinor: number;
  cashMinor: number;
  receivablesMinor: number;
  inventoryMinor: number;
  assetsMinor: number;
  liabilitiesAndEquityMinor: number;
  trialBalanceTotalMinor: number;
  profitMinor: number;
}

export const CONSTRUCTION_BASE_CASE: ConstructionBaseCase = {
  contractMinor: 500_000_000,
  estimatedTotalCostMinor: 400_000_000,
  completionPercent: 35,
  certifiedMinor: 150_000_000,
  receivableMinor: 127_500_000,
  retentionMinor: 7_500_000,
  customerAdvanceMinor: 50_000_000,
  advanceRecoveredMinor: 15_000_000,
  customerCollectionsMinor: 100_000_000,
  capitalMinor: 150_000_000,
  equipmentMinor: 48_000_000,
  materialPurchasesMinor: 90_000_000,
  materialsUsedMinor: 70_000_000,
  wagesMinor: 37_600_000,
  subcontractorCostMinor: 30_000_000,
  supplierPaymentsMinor: 60_000_000,
  administrativeExpenseMinor: 9_000_000,
  depreciationMinor: 2_400_000
};

function assertMinorUnit(value: number, field: string): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`${field} must be a non-negative safe integer in minor units`);
  }
}

export function calculateConstructionOutcome(
  input: ConstructionBaseCase
): ConstructionOutcome {
  for (const [field, value] of Object.entries(input)) {
    assertMinorUnit(value, field);
  }
  if (input.completionPercent > 100) {
    throw new RangeError('completionPercent must not exceed 100');
  }

  const recognizedRevenueMinor = Math.floor(
    (input.contractMinor * input.completionPercent + 50) / 100
  );
  const estimatedContractProfitMinor =
    input.contractMinor - input.estimatedTotalCostMinor;
  const netContractPositionMinor =
    recognizedRevenueMinor -
    input.certifiedMinor -
    (input.customerAdvanceMinor - input.advanceRecoveredMinor);
  const cashMinor =
    input.capitalMinor +
    input.customerAdvanceMinor +
    input.customerCollectionsMinor -
    input.equipmentMinor -
    input.wagesMinor -
    input.administrativeExpenseMinor -
    input.supplierPaymentsMinor;
  const receivablesMinor =
    input.receivableMinor + input.retentionMinor - input.customerCollectionsMinor;
  const inventoryMinor = input.materialPurchasesMinor - input.materialsUsedMinor;
  const profitMinor =
    recognizedRevenueMinor -
    input.materialsUsedMinor -
    input.wagesMinor -
    input.subcontractorCostMinor -
    input.administrativeExpenseMinor -
    input.depreciationMinor;
  const assetsMinor =
    cashMinor +
    receivablesMinor +
    inventoryMinor +
    Math.max(0, netContractPositionMinor) +
    input.equipmentMinor -
    input.depreciationMinor;
  const liabilitiesAndEquityMinor =
    input.materialPurchasesMinor +
    input.subcontractorCostMinor -
    input.supplierPaymentsMinor +
    Math.max(0, -netContractPositionMinor) +
    input.capitalMinor +
    profitMinor;
  const totalExpensesMinor =
    input.materialsUsedMinor +
    input.wagesMinor +
    input.subcontractorCostMinor +
    input.administrativeExpenseMinor +
    input.depreciationMinor;
  const trialBalanceTotalMinor =
    cashMinor +
    receivablesMinor +
    inventoryMinor +
    Math.max(0, recognizedRevenueMinor - input.certifiedMinor) +
    input.equipmentMinor +
    totalExpensesMinor;

  return {
    completionPercent: input.completionPercent,
    recognizedRevenueMinor,
    estimatedContractProfitMinor,
    netContractPositionMinor,
    cashMinor,
    receivablesMinor,
    inventoryMinor,
    assetsMinor,
    liabilitiesAndEquityMinor,
    trialBalanceTotalMinor,
    profitMinor
  };
}

export function estimateExpectedLossProvisionMinor(
  contractValueMinor: number,
  forecastTotalCostMinor: number,
  recognizedLossMinor: number
): number {
  for (const [field, value] of Object.entries({
    contractValueMinor,
    forecastTotalCostMinor,
    recognizedLossMinor
  })) {
    assertMinorUnit(value, field);
  }
  return Math.max(0, forecastTotalCostMinor - contractValueMinor - recognizedLossMinor);
}
