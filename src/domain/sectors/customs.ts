export interface CustomsBaseCase {
  cifValueMinor: number;
  customsDutyRateBps: number;
  serviceFeeRateBps: number;
  portStorageMinor: number;
  clientAdvanceMinor: number;
  brokerageFeeMinor: number;
}

export const CUSTOMS_BASE_CASE: CustomsBaseCase = {
  cifValueMinor: 55_000_000,
  customsDutyRateBps: 1_000,
  serviceFeeRateBps: 100,
  portStorageMinor: 1_950_000,
  clientAdvanceMinor: 10_000_000,
  brokerageFeeMinor: 1_500_000
};

export interface CustomsOutcome {
  customsDutyMinor: number;
  serviceFeeMinor: number;
  totalDisbursementsMinor: number;
  remainingAdvanceMinor: number;
  netBrokerRevenueMinor: number;
}

function assertNonNegativeInt(value: number, field: string): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`${field} must be a non-negative safe integer in minor units`);
  }
}

export function calculateCustomsOutcome(input: CustomsBaseCase): CustomsOutcome {
  for (const [field, value] of Object.entries(input)) {
    assertNonNegativeInt(value, field);
  }
  if (input.customsDutyRateBps > 10_000 || input.serviceFeeRateBps > 10_000) {
    throw new RangeError('Rates in basis points must not exceed 10,000');
  }

  const customsDutyMinor = Math.floor(
    (input.cifValueMinor * input.customsDutyRateBps + 5_000) / 10_000
  );
  const serviceFeeMinor = Math.floor(
    (input.cifValueMinor * input.serviceFeeRateBps + 5_000) / 10_000
  );
  const totalDisbursementsMinor =
    customsDutyMinor + serviceFeeMinor + input.portStorageMinor;
  const remainingAdvanceMinor =
    input.clientAdvanceMinor - totalDisbursementsMinor - input.brokerageFeeMinor;

  return {
    customsDutyMinor,
    serviceFeeMinor,
    totalDisbursementsMinor,
    remainingAdvanceMinor,
    netBrokerRevenueMinor: input.brokerageFeeMinor
  };
}