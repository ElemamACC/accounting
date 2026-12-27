import { describe, expect, it } from 'vitest';
import { settleForeignCurrencyPart } from '../src/domain/fx.js';
import { reconcileBank } from '../src/domain/bankRec.js';
import { calculatePayroll } from '../src/domain/payroll.js';
import {
  calculateLetterOfCreditCashSettlement,
  calculateLetterOfCreditCost
} from '../src/domain/trade.js';

describe('trade, FX, payroll and bank reconciliation', () => {
  it('calculates capitalizable LC costs, restricted margin and settlement', () => {
    const cost = calculateLetterOfCreditCost(
      {
        goodsMinor: 50_000_000,
        freightMinor: 4_000_000,
        insuranceMinor: 1_000_000,
        customsDutiesMinor: 5_000_000,
        directlyAttributableFeesMinor: 500_000,
        financingCostsMinor: 50_000,
        correctionFeesMinor: 100_000,
        units: 1_000
      },
      10_000_000
    );
    expect(cost).toEqual({
      inventoryCostMinor: 60_500_000,
      unitCostMinor: 60_500,
      periodExpenseMinor: 150_000,
      cashMarginRestrictedAssetMinor: 10_000_000
    });
    expect(
      calculateLetterOfCreditCashSettlement(
        cost.inventoryCostMinor,
        cost.cashMarginRestrictedAssetMinor
      )
    ).toBe(50_500_000);
  });

  it('recognizes exchange differences on the settled portion only', () => {
    expect(
      settleForeignCurrencyPart({
        originalForeignUnits: 1_000,
        settledForeignUnits: 400,
        carryingRateMinorPerForeignUnit: 5_000,
        settlementRateMinorPerForeignUnit: 5_200
      })
    ).toEqual({
      settledCarryingAmountMinor: 2_000_000,
      settlementCashMinor: 2_080_000,
      realizedGainOrLossMinor: -80_000,
      remainingForeignUnits: 600,
      remainingCarryingAmountMinor: 3_000_000
    });
  });

  it('matches assumed payroll and advanced bank reconciliation examples', () => {
    expect(
      calculatePayroll({
        grossPayMinor: 5_000_000,
        employeeContributionBps: 500,
        incomeTaxAfterContributionBps: 1_000,
        employerContributionBps: 1_000
      })
    ).toEqual({
      employeeContributionMinor: 250_000,
      taxablePayMinor: 4_750_000,
      incomeTaxMinor: 475_000,
      netPayMinor: 4_275_000,
      employerContributionMinor: 500_000,
      totalEmployerCostMinor: 5_500_000
    });
    expect(
      reconcileBank({
        cashBookBalanceMinor: 50_000_000,
        bouncedChequesMinor: 2_000_000,
        bankFeesMinor: 150_000,
        bankCreditNotesMinor: 1_950_000,
        bankStatementBalanceMinor: 48_300_000,
        depositsInTransitMinor: 6_000_000,
        outstandingChequesMinor: 4_500_000
      })
    ).toEqual({
      adjustedCashBookMinor: 49_800_000,
      adjustedBankStatementMinor: 49_800_000,
      differenceMinor: 0,
      reconciled: true
    });
  });
});
