import { describe, expect, it } from 'vitest';
import {
  calculateBreakEven,
  calculateMaterialVariances,
  compareMakeOrBuy
} from '../src/domain/managerial.js';
import {
  calculateFinancialRatios,
  calculateHorizontalAnalysis,
  calculateVerticalAnalysis
} from '../src/domain/ratios.js';

describe('managerial and financial analysis', () => {
  it('calculates the break-even, make-or-buy and material variance benchmarks', () => {
    expect(
      calculateBreakEven({
        fixedCostsMinor: 60_000_000,
        sellingPriceMinor: 50_000,
        variableCostPerUnitMinor: 30_000
      })
    ).toEqual({
      contributionPerUnitMinor: 20_000,
      breakEvenUnits: 3_000,
      breakEvenRevenueMinor: 150_000_000
    });

    expect(
      compareMakeOrBuy({
        units: 5_000,
        variableManufacturingCostPerUnitMinor: 30_000,
        avoidableFixedManufacturingCostsMinor: 20_000_000,
        purchasePricePerUnitMinor: 36_000
      })
    ).toEqual({
      makeCostMinor: 170_000_000,
      buyCostMinor: 180_000_000,
      preferred: 'make',
      savingsMinor: 10_000_000
    });

    expect(
      calculateMaterialVariances({
        standardQuantity: 2_000,
        standardPriceMinor: 10_000,
        actualQuantity: 2_100,
        actualPriceMinor: 10_500
      })
    ).toEqual({
      priceVarianceMinor: 1_050_000,
      quantityVarianceMinor: 1_000_000,
      priceFavorable: false,
      quantityFavorable: false
    });
  });

  it('calculates ratios and analysis percentages to two decimals', () => {
    expect(
      calculateFinancialRatios({
        currentAssetsMinor: 100_000,
        inventoryMinor: 30_000,
        currentLiabilitiesMinor: 50_000,
        totalLiabilitiesMinor: 80_000,
        equityMinor: 120_000,
        revenueMinor: 200_000,
        costOfSalesMinor: 120_000,
        netProfitMinor: 20_000,
        totalAssetsMinor: 300_000
      })
    ).toEqual({
      currentRatio: 2,
      quickRatio: 1.4,
      debtToEquity: 0.6666666666666666,
      grossMarginPercent: 40,
      netMarginPercent: 10,
      returnOnAssetsPercent: 6.67
    });
    expect(calculateHorizontalAnalysis(100, 125)).toEqual({
      varianceMinor: 25,
      variancePercent: 25
    });
    expect(calculateVerticalAnalysis(25, 200)).toBe(12.5);
  });

  it('requires valid input and preserves undefined ratios as null', () => {
    expect(() =>
      calculateBreakEven({
        fixedCostsMinor: 60,
        sellingPriceMinor: 30,
        variableCostPerUnitMinor: 30
      })
    ).toThrow(RangeError);
    expect(
      calculateHorizontalAnalysis(0, 100).variancePercent
    ).toBeNull();
    expect(
      calculateVerticalAnalysis(100, 0)
    ).toBeNull();
  });
});
