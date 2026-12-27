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

function balancesFromEntries(
  entries: JournalLine[][]
): Map<string, number> {
  const balances = new Map<string, number>();
  for (const entry of entries) {
    for (const line of entry) {
      const signedAmount = line.side === 'debit' ? line.amount : -line.amount;
      balances.set(line.account, (balances.get(line.account) ?? 0) + signedAmount);
    }
  }
  return balances;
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

  it('derives contract totals from all base-case entries and makes the service-fee assumption explicit', () => {
    const balances = balancesFromEntries(sectorPackage.cases[0].journalEntries);
    const cashMinor = (balances.get('cash') ?? 0) + (balances.get('bank') ?? 0);
    const assetsMinor =
      cashMinor +
      (balances.get('guest-receivable') ?? 0) +
      (balances.get('inventory') ?? 0) +
      (balances.get('furniture') ?? 0) +
      (balances.get('accumulated-depreciation') ?? 0);
    const revenueMinor = ['room-revenue', 'food-revenue', 'events-revenue'].reduce(
      (sum, account) => sum - (balances.get(account) ?? 0),
      0
    );
    const expenseMinor = [...balances.entries()]
      .filter(([account]) =>
        ['consumption-expense', 'wages-expense', 'utilities-expense', 'depreciation-expense']
          .includes(account)
      )
      .reduce((sum, [, balance]) => sum + balance, 0);
    const profitMinor = revenueMinor - expenseMinor;
    const trialBalanceMinor = [...balances.values()].reduce(
      (sum, balance) => sum + Math.max(0, balance),
      0
    );
    const liabilitiesAndEquityMinor =
      -(balances.get('accounts-payable') ?? 0) -
      (balances.get('tourism-fee-payable') ?? 0) -
      (balances.get('capital') ?? 0) +
      profitMinor;

    expect(cashMinor).toBe(285_488_000);
    expect(profitMinor).toBe(118_000_000);
    expect(assetsMinor).toBe(437_488_000);
    expect(liabilitiesAndEquityMinor).toBe(assetsMinor);
    expect(trialBalanceMinor).toBe(521_488_000);
  });

  it('includes three bilingual cases without repeating transactions', () => {
    expect(sectorPackage.cases).toHaveLength(3);
    expect(sectorPackage.serviceFeeTreatment).toBe(
      'training-assumption-collected-for-employees'
    );
    for (const scenario of sectorPackage.cases) {
      expect(scenario.concept.ar).toBeTruthy();
      expect(scenario.concept.en).toBeTruthy();
      for (const entry of scenario.journalEntries ?? []) {
        expect(isBalanced(entry)).toBe(true);
      }
    }
    expect(sectorPackage.cases[1].journalEntries).toBeUndefined();
  });
});
