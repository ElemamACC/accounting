import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  calculateConstructionOutcome,
  CONSTRUCTION_BASE_CASE,
  estimateExpectedLossProvisionMinor
} from '../src/domain/sectors/construction.js';
import type { JournalLine } from '../src/domain/types.js';

const sectorPackage = JSON.parse(
  readFileSync(resolve(process.cwd(), 'public/content/project-construction-01.json'), 'utf8')
);

function isBalanced(lines: JournalLine[]): boolean {
  const debit = lines
    .filter((line) => line.side === 'debit')
    .reduce((sum, line) => sum + line.amount, 0);
  const credit = lines
    .filter((line) => line.side === 'credit')
    .reduce((sum, line) => sum + line.amount, 0);
  return debit > 0 && debit === credit;
}

describe('Construction sector', () => {
  it('matches the 35% progress benchmark with balanced statements and trial balance', () => {
    const outcome = calculateConstructionOutcome(CONSTRUCTION_BASE_CASE);

    expect(outcome.recognizedRevenueMinor).toBe(175_000_000);
    expect(outcome.estimatedContractProfitMinor).toBe(100_000_000);
    expect(outcome.netContractPositionMinor).toBe(-10_000_000);
    expect(outcome.cashMinor).toBe(145_400_000);
    expect(outcome.profitMinor).toBe(26_000_000);
    expect(outcome.assetsMinor).toBe(246_000_000);
    expect(outcome.liabilitiesAndEquityMinor).toBe(outcome.assetsMinor);
    expect(outcome.trialBalanceTotalMinor).toBe(422_400_000);
  });

  it('includes three bilingual cases with balanced journal examples', () => {
    expect(sectorPackage.cases).toHaveLength(3);
    for (const scenario of sectorPackage.cases) {
      expect(scenario.concept.ar).toBeTruthy();
      expect(scenario.concept.en).toBeTruthy();
      for (const entry of scenario.journalEntries) {
        expect(isBalanced(entry)).toBe(true);
      }
    }
    expect(sectorPackage.cases[1].openingRetentionReceivableMinor).toBe(25_000_000);
    expect(sectorPackage.cases[1].journalEntries[0]).toContainEqual(
      { account: 'retention-receivable', side: 'debit', amount: 25_000_000 }
    );
    expect(sectorPackage.cases[2].lossProvisionMinor).toBe(45_000_000);
    expect(estimateExpectedLossProvisionMinor(500_000_000, 560_000_000, 15_000_000))
      .toBe(45_000_000);
  });
});
