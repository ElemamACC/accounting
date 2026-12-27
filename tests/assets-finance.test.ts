import { describe, expect, it } from 'vitest';
import {
  assessImpairment,
  calculateDisposalResult,
  doubleDecliningBalanceSchedule,
  straightLineSchedule
} from '../src/domain/fixedAssets.js';
import {
  buildLeaseLiabilitySchedule,
  measureLease
} from '../src/domain/leases.js';
import { calculateInvestmentMetrics } from '../src/domain/finance.js';

describe('fixed assets, lease measurement and investment appraisal', () => {
  it('calculates residual-safe depreciation, impairment and disposal', () => {
    expect(
      doubleDecliningBalanceSchedule({
        costMinor: 10_000,
        residualValueMinor: 1_000,
        usefulLifeYears: 5
      })
    ).toEqual([4_000, 2_400, 1_440, 864, 296]);
    expect(
      straightLineSchedule({
        costMinor: 10_000,
        residualValueMinor: 1_000,
        usefulLifeYears: 3
      })
    ).toEqual([3_000, 3_000, 3_000]);
    expect(assessImpairment(8_000, 6_000, 5_500)).toEqual({
      recoverableAmountMinor: 6_000,
      impairmentLossMinor: 2_000,
      carryingAmountAfterImpairmentMinor: 6_000
    });
    expect(calculateDisposalResult(7_500, 8_000).gainOrLossMinor).toBe(-500);
  });

  it('measures a three-year lease and closes the final rounded liability', () => {
    const measurement = measureLease({
      annualPaymentMinor: 12_000_000,
      annualDiscountRateBps: 1_000,
      termYears: 3
    });
    expect(measurement.initialLeaseLiabilityMinor).toBe(29_842_224);
    const schedule = buildLeaseLiabilitySchedule(
      measurement,
      12_000_000,
      1_000,
      3
    );
    expect(schedule).toHaveLength(3);
    expect(schedule[2]?.closingLiabilityMinor).toBe(0);
  });

  it('matches the five-year base-case decision metrics', () => {
    const metrics = calculateInvestmentMetrics(
      120_000_000,
      [35_600_000, 35_600_000, 35_600_000, 35_600_000, 65_600_000],
      1_200
    );
    expect(metrics.netPresentValueMinor).toBe(25_352_840);
    expect(metrics.internalRateOfReturnPercent).toBe(19.49);
    expect(metrics.profitabilityIndex).toBe(1.21);
    expect(metrics.paybackYears).toBeCloseTo(3.37, 2);
    expect(metrics.discountedPaybackYears).toBeCloseTo(4.32, 2);
  });
});
