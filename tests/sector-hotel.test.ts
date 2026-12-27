import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { calculateHotelOutcome, HOTEL_BASE_CASE } from '../src/domain/sectors/hotel.js';
import type { JournalLine } from '../src/domain/types.js';

const sectorPackage = JSON.parse(
  readFileSync(resolve(process.cwd(), 'public/content/project-hotel-01.json'), 'utf8')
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

describe('Hotel sector', () => {
  it('matches occupancy, ADR, RevPAR, profit, cash, trial balance, and assets', () => {
    const outcome = calculateHotelOutcome(HOTEL_BASE_CASE);

    expect(outcome.occupancyPercent).toBe(60);
    expect(outcome.adrMinor).toBe(200_000);
    expect(outcome.revparMinor).toBe(120_000);
    expect(outcome.profitMinor).toBe(118_000_000);
    expect(outcome.cashMinor).toBe(285_488_000);
    expect(outcome.trialBalanceTotalMinor).toBe(521_488_000);
    expect(outcome.assetsMinor).toBe(437_488_000);
    expect(outcome.liabilitiesAndEquityMinor).toBe(outcome.assetsMinor);
  });

  it('includes three balanced bilingual cases and makes the service-fee assumption explicit', () => {
    expect(sectorPackage.cases).toHaveLength(3);
    expect(sectorPackage.serviceFeeTreatment).toBe(
      'training-assumption-collected-for-employees'
    );
    for (const scenario of sectorPackage.cases) {
      expect(scenario.concept.ar).toBeTruthy();
      expect(scenario.concept.en).toBeTruthy();
      for (const entry of scenario.journalEntries) {
        expect(isBalanced(entry)).toBe(true);
      }
    }
  });
});
