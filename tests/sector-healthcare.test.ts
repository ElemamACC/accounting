import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  calculateHealthcareOutcome,
  HEALTHCARE_BASE_CASE
} from '../src/domain/sectors/healthcare.js';
import type { JournalLine } from '../src/domain/types.js';

const sectorPackage = JSON.parse(
  readFileSync(resolve(process.cwd(), 'public/content/project-healthcare-01.json'), 'utf8')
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

describe('Healthcare sector', () => {
  it('separates denials from ECL and matches collection, profit, cash, trial balance, and assets', () => {
    const outcome = calculateHealthcareOutcome(HEALTHCARE_BASE_CASE);

    expect(outcome.collectionPercent).toBe(69.23);
    expect(outcome.rejectionPercent).toBe(7.14);
    expect(outcome.eclAllowanceMinor).toBe(1_000_000);
    expect(outcome.profitMinor).toBe(35_000_000);
    expect(outcome.cashMinor).toBe(105_000_000);
    expect(outcome.trialBalanceTotalMinor).toBe(267_000_000);
    expect(outcome.assetsMinor).toBe(200_000_000);
    expect(outcome.liabilitiesAndEquityMinor).toBe(outcome.assetsMinor);
  });

  it('includes three balanced bilingual cases and labels the ECL percentage as hypothetical', () => {
    expect(sectorPackage.cases).toHaveLength(3);
    expect(sectorPackage.eclRateStatus).toBe('hypothetical-training');
    for (const scenario of sectorPackage.cases) {
      expect(scenario.concept.ar).toBeTruthy();
      expect(scenario.concept.en).toBeTruthy();
      for (const entry of scenario.journalEntries) {
        expect(isBalanced(entry)).toBe(true);
      }
    }
  });
});
