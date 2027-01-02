export interface HealthcareBaseCase {
  capitalMinor: number;
  equipmentMinor: number;
  drugPurchasesMinor: number;
  serviceRevenueMinor: number;
  cashServicesMinor: number;
  insuranceClaimsMinor: number;
  rejectedClaimsMinor: number;
  insuranceCollectionsMinor: number;
  drugsUsedMinor: number;
  expiredDrugsMinor: number;
  wagesMinor: number;
  supplierPaymentsMinor: number;
  eclRatePercent: number;
  depreciationMinor: number;
}

export const HEALTHCARE_BASE_CASE: HealthcareBaseCase = {
  capitalMinor: 150_000_000,
  equipmentMinor: 60_000_000,
  drugPurchasesMinor: 40_000_000,
  serviceRevenueMinor: 100_000_000,
  cashServicesMinor: 30_000_000,
  insuranceClaimsMinor: 70_000_000,
  rejectedClaimsMinor: 5_000_000,
  insuranceCollectionsMinor: 45_000_000,
  drugsUsedMinor: 22_000_000,
  expiredDrugsMinor: 1_000_000,
  wagesMinor: 35_000_000,
  supplierPaymentsMinor: 25_000_000,
  eclRatePercent: 5,
  depreciationMinor: 1_000_000
};

export interface HealthcareOutcome {
  collectionPercent: number | null;
  rejectionPercent: number;
  profitMinor: number;
  cashMinor: number;
  grossInsuranceReceivableMinor: number;
  eclAllowanceMinor: number;
  inventoryMinor: number;
  assetsMinor: number;
  liabilitiesAndEquityMinor: number;
  trialBalanceTotalMinor: number;
}

function percentageToTwoDecimals(numerator: number, denominator: number): number {
  return Math.floor((numerator * 10_000 + denominator / 2) / denominator) / 100;
}

function roundHalfUp(numerator: number, denominator: number): number {
  return Math.floor((numerator + denominator / 2) / denominator);
}

export function calculateHealthcareOutcome(input: HealthcareBaseCase): HealthcareOutcome {
  for (const [field, value] of Object.entries(input)) {
    if (!Number.isSafeInteger(value) || value < 0) {
      throw new RangeError(`${field} must be a non-negative safe integer`);
    }
  }
  if (input.serviceRevenueMinor <= 0 || input.insuranceClaimsMinor <= 0) {
    throw new RangeError('Service revenue and claims must be greater than zero');
  }
  if (
    input.rejectedClaimsMinor > input.insuranceClaimsMinor ||
    input.insuranceCollectionsMinor >
      input.insuranceClaimsMinor - input.rejectedClaimsMinor
  ) {
    throw new RangeError('Rejected and collected claims exceed the submitted claim balance');
  }
  if (input.eclRatePercent > 100) {
    throw new RangeError('eclRatePercent must not exceed 100');
  }

  if(input.serviceRevenueMinor!==input.cashServicesMinor+input.insuranceClaimsMinor||input.drugsUsedMinor+input.expiredDrugsMinor>input.drugPurchasesMinor||input.depreciationMinor>input.equipmentMinor||input.supplierPaymentsMinor>input.drugPurchasesMinor)throw new RangeError('Inconsistent healthcare balances');
  const netRevenueMinor = input.serviceRevenueMinor - input.rejectedClaimsMinor;
  const grossInsuranceReceivableMinor =
    input.insuranceClaimsMinor -
    input.rejectedClaimsMinor -
    input.insuranceCollectionsMinor;
  const eclAllowanceMinor = roundHalfUp(
    grossInsuranceReceivableMinor * input.eclRatePercent,
    100
  );
  const inventoryMinor =
    input.drugPurchasesMinor - input.drugsUsedMinor - input.expiredDrugsMinor;
  const profitMinor =
    netRevenueMinor -
    input.drugsUsedMinor -
    input.expiredDrugsMinor -
    input.wagesMinor -
    eclAllowanceMinor -
    input.depreciationMinor;
  const cashMinor =
    input.capitalMinor +
    input.cashServicesMinor +
    input.insuranceCollectionsMinor -
    input.equipmentMinor -
    input.supplierPaymentsMinor -
    input.wagesMinor;
  const assetsMinor =
    cashMinor +
    grossInsuranceReceivableMinor -
    eclAllowanceMinor +
    inventoryMinor +
    input.equipmentMinor -
    input.depreciationMinor;
  const liabilitiesAndEquityMinor =
    input.drugPurchasesMinor -
    input.supplierPaymentsMinor +
    input.capitalMinor +
    profitMinor;
  const trialBalanceTotalMinor =
    cashMinor +
    grossInsuranceReceivableMinor +
    inventoryMinor +
    input.equipmentMinor +
    input.rejectedClaimsMinor +
    input.drugsUsedMinor +
    input.expiredDrugsMinor +
    input.wagesMinor +
    eclAllowanceMinor +
    input.depreciationMinor;

  return {
    collectionPercent: input.insuranceClaimsMinor===input.rejectedClaimsMinor?null:percentageToTwoDecimals(
      input.insuranceCollectionsMinor,
      input.insuranceClaimsMinor - input.rejectedClaimsMinor
    ),
    rejectionPercent: percentageToTwoDecimals(
      input.rejectedClaimsMinor,
      input.insuranceClaimsMinor
    ),
    profitMinor,
    cashMinor,
    grossInsuranceReceivableMinor,
    eclAllowanceMinor,
    inventoryMinor,
    assetsMinor,
    liabilitiesAndEquityMinor,
    trialBalanceTotalMinor
  };
}