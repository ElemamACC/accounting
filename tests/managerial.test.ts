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
        fixedCostsMinor: 6_000_000,
        sellingPriceMinor: 5_000,
        variableCostPerUnitMinor: 3_000
      })
    ).toEqual({
      contributionPerUnitMinor: 2_000,
      breakEvenUnits: 3_000,
      breakEvenRevenueMinor: 15_000_000
    });

    expect(
      compareMakeOrBuy({
        units: 5_000,
        variableManufacturingCostPerUnitMinor: 3_000,
        avoidableFixedManufacturingCostsMinor: 2_000_000,
        purchasePricePerUnitMinor: 3_600
      })
    ).toEqual({
      makeCostMinor: 17_000_000,
      buyCostMinor: 18_000_000,
      preferred: 'make',
      savingsMinor: 1_000_000
    });

    expect(
      calculateMaterialVariances({
        standardQuantity: 2_000,
        standardPriceMinor: 1_000,
        actualQuantity: 2_100,
        actualPriceMinor: 1_050
      })
    ).toEqual({
      priceVarianceMinor: 105_000,
      quantityVarianceMinor: 100_000,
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
