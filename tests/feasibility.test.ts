import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildComprehensiveBudget } from '../src/domain/budget.js';
import { estimateFeasibility } from '../src/domain/feasibility.js';

const feasibilityPackage = JSON.parse(
  readFileSync(
    resolve(process.cwd(), 'public/content/feasibility-01.json'),
    'utf8'
  )
) as { project: Parameters<typeof estimateFeasibility>[0] };

describe('comprehensive budgets and feasibility estimates', () => {
  it('builds sales, production, purchases, cash and flexible budgets', () => {
    const budget = buildComprehensiveBudget({
      salesUnits: 1_000,
      sellingPriceMinor: 5_000,
      desiredEndingInventoryUnits: 100,
      openingInventoryUnits: 50,
      materialsPerUnit: 2,
      desiredEndingMaterialsInventoryUnits: 0,
      openingMaterialsInventoryUnits: 0,
      materialCostPerUnitMinor: 1_000,
      variableConversionCostPerUnitMinor: 500,
      fixedManufacturingCostsMinor: 500_000,
      variableSellingCostPerUnitMinor: 200,
      fixedSellingAndAdminCostsMinor: 300_000,
      openingCashMinor: 1_000_000,
      collectionRatePercent: 90,
      paymentRatePercent: 80
    });

    expect(budget.salesRevenueMinor).toBe(5_000_000);
    expect(budget.productionUnits).toBe(1_050);
    expect(budget.materialsPurchasesUnits).toBe(2_100);
    expect(budget.materialsPurchasesMinor).toBe(2_100_000);
    expect(budget.budgetedProfitMinor).toBe(1_375_000);
    expect(budget.endingCashMinor).toBe(2_600_000);
    expect(budget.flexibleBudgetAtSalesVolume.operatingProfitMinor).toBe(
      budget.budgetedProfitMinor
    );
  });

  it('matches the five-year packaging line scenario cash-flow inputs', () => {
    const estimate = estimateFeasibility(feasibilityPackage.project);
    expect(estimate.initialInvestmentMinor).toBe(120_000_000);
    expect(estimate.scenarios.map((scenario) => scenario.annualOperatingCashFlowMinor))
      .toEqual([26_640_000, 35_600_000, 44_560_000]);
    expect(estimate.scenarios[1]?.annualCashFlowsMinor).toEqual([
      35_600_000,
      35_600_000,
      35_600_000,
      35_600_000,
      55_600_000
    ]);
  });

  it('rejects invalid project durations and budget inventory targets', () => {
    expect(() =>
      estimateFeasibility({
        ...feasibilityPackage.project,
        workingCapitalRecoveryYear: 6
      })
    ).toThrow(RangeError);
    expect(() =>
      buildComprehensiveBudget({
        salesUnits: 10,
        sellingPriceMinor: 100,
        desiredEndingInventoryUnits: 0,
        openingInventoryUnits: 11,
        materialsPerUnit: 1,
        desiredEndingMaterialsInventoryUnits: 0,
        openingMaterialsInventoryUnits: 0,
        materialCostPerUnitMinor: 1,
        variableConversionCostPerUnitMinor: 1,
        fixedManufacturingCostsMinor: 1,
        variableSellingCostPerUnitMinor: 1,
        fixedSellingAndAdminCostsMinor: 1,
        openingCashMinor: 0,
        collectionRatePercent: 100,
        paymentRatePercent: 100
      })
    ).toThrow(RangeError);
  });
});
