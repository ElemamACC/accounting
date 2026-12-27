import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { discountBill, classifyOverdraft } from '../src/domain/banking.js';
import { assessGuaranteeClaim, calculateGuaranteeCost } from '../src/domain/guarantees.js';
import {
  calculateDeferredTax,
  estimateZakatTrainingOnly,
  reconcileTaxableProfit
} from '../src/domain/taxRecon.js';

const bankingPackage = JSON.parse(
  readFileSync(resolve(process.cwd(), 'public/content/trade-banking.json'), 'utf8')
) as {
  letterOfCreditCycle: { ar: string; en: string }[];
  taxExamples: { deferredTax: { expectedDeferredTaxLiabilityMinor: number } };
};

describe('guarantees, banking and practical tax reconciliation', () => {
  it('calculates restricted guarantee margin, commission and a probable provision', () => {
    expect(
      calculateGuaranteeCost({
        faceValueMinor: 25_000_000,
        cashMarginPercentBps: 1_000,
        annualCommissionPercentBps: 150,
        termMonths: 12
      })
    ).toEqual({
      restrictedCashMarginMinor: 2_500_000,
      annualCommissionMinor: 375_000,
      monthlyCommissionMinor: 31_250
    });
    expect(assessGuaranteeClaim('probable', 1_000_000)).toEqual({
      provisionRequired: true,
      provisionMinor: 1_000_000
    });
  });

  it('calculates discounted bill, overdraft and deferred/current tax examples', () => {
    expect(discountBill(10_000_000, 1_200, 90, true)).toEqual({
      discountMinor: 300_000,
      proceedsMinor: 9_700_000,
      remainsRecognizedWithRecourse: true,
      borrowingLiabilityMinor: 9_700_000
    });
    expect(classifyOverdraft(2_000_000, false)).toEqual({
      overdraftLiabilityMinor: 2_000_000,
      includedInCashAndCashEquivalents: false
    });
    expect(
      calculateDeferredTax(80_000_000, 70_000_000, 2_000, true)
        .deferredTaxLiabilityMinor
    ).toBe(bankingPackage.taxExamples.deferredTax.expectedDeferredTaxLiabilityMinor);
    expect(reconcileTaxableProfit(80_000_000, 5_000_000, 2_000_000, 2_000))
      .toEqual({
        accountingProfitMinor: 80_000_000,
        taxableProfitMinor: 83_000_000,
        currentTaxMinor: 16_600_000
      });
    expect(estimateZakatTrainingOnly(10_000_000, 250).disclaimer).toContain(
      'not a fatwa'
    );
  });

  it('keeps trade content bilingual and avoids implying local legal rules', () => {
    expect(bankingPackage.letterOfCreditCycle.length).toBeGreaterThanOrEqual(6);
    for (const step of bankingPackage.letterOfCreditCycle) {
      expect(step.ar).toBeTruthy();
      expect(step.en).toBeTruthy();
    }
  });
});
