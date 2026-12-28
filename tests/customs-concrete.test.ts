import { describe, expect, it } from 'vitest';
import { CUSTOMS_BASE_CASE, calculateCustomsOutcome } from '../src/domain/sectors/customs.js';
import { CONCRETE_BASE_CASE, calculateConcreteOutcome } from '../src/domain/sectors/concrete.js';

describe('customs and concrete sector calculators', () => {
  it('calculates customs CIF disbursements and net agent revenue accurately', () => {
    const res = calculateCustomsOutcome(CUSTOMS_BASE_CASE);
    expect(res.customsDutyMinor).toBe(5_500_000);
    expect(res.serviceFeeMinor).toBe(550_000);
    expect(res.totalDisbursementsMinor).toBe(8_000_000);
    expect(res.remainingAdvanceMinor).toBe(500_000);
    expect(res.netBrokerRevenueMinor).toBe(1_500_000);
  });

  it('calculates ready-mix concrete production cost separately from delivery expense', () => {
    const res = calculateConcreteOutcome(CONCRETE_BASE_CASE);
    expect(res.unitProductionCostMinor).toBe(338_000);
    expect(res.totalProductionCostMinor).toBe(33_800_000);
    expect(res.totalDeliveryExpenseMinor).toBe(2_700_000);
    expect(res.totalRevenueMinor).toBe(50_000_000);
    expect(res.grossProfitMinor).toBe(16_200_000);
    expect(res.netOperatingProfitMinor).toBe(13_500_000);
  });
});