import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  calculateRecipeCostMinor,
  calculateRestaurantOutcome,
  RESTAURANT_BASE_CASE
} from '../src/domain/sectors/restaurant.js';
import type { JournalLine } from '../src/domain/types.js';

const sectorPackage = JSON.parse(
  readFileSync(resolve(process.cwd(), 'public/content/project-restaurant-01.json'), 'utf8')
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

describe('Restaurant sector', () => {
  it('matches the Food Cost, profit, inventory, cash, trial balance, and assets benchmarks', () => {
    const outcome = calculateRestaurantOutcome(RESTAURANT_BASE_CASE);

    expect(outcome.foodCostPercent).toBe(29);
    expect(outcome.profitMinor).toBe(15_000_000);
    expect(outcome.inventoryMinor).toBe(14_000_000);
    expect(outcome.cashMinor).toBe(67_400_000);
    expect(outcome.trialBalanceTotalMinor).toBe(140_400_000);
    expect(outcome.assetsMinor).toBe(105_000_000);
  });

  it('derives the contract totals from the complete case journal', () => {
    const balances = balancesFromEntries(sectorPackage.cases[0].journalEntries);
    const cashMinor = (balances.get('cash') ?? 0) + (balances.get('bank') ?? 0);
    const inventoryMinor = balances.get('inventory') ?? 0;
    const assetsMinor =
      cashMinor +
      inventoryMinor +
      (balances.get('equipment') ?? 0) +
      (balances.get('accumulated-depreciation') ?? 0);
    const profitMinor =
      -(balances.get('sales') ?? 0) -
      [...balances.entries()]
        .filter(([account]) => account.endsWith('-expense') || account === 'food-cost')
        .reduce((sum, [, balance]) => sum + balance, 0);
    const trialBalanceMinor = [...balances.values()].reduce(
      (sum, balance) => sum + Math.max(0, balance),
      0
    );
    const liabilitiesAndEquityMinor =
      -(balances.get('accounts-payable') ?? 0) -
      (balances.get('capital') ?? 0) +
      profitMinor;

    expect(cashMinor).toBe(67_400_000);
    expect(inventoryMinor).toBe(14_000_000);
    expect(profitMinor).toBe(15_000_000);
    expect(assetsMinor).toBe(105_000_000);
    expect(liabilitiesAndEquityMinor).toBe(assetsMinor);
    expect(trialBalanceMinor).toBe(140_400_000);
  });

  it('calculates standard recipe costs with half-up rounding and accepts analysis-only cases', () => {
    expect(calculateRecipeCostMinor(1_250_000, 50)).toBe(25_000);
    expect(calculateRecipeCostMinor(5, 2)).toBe(3);
    expect(sectorPackage.cases).toHaveLength(3);

    for (const scenario of sectorPackage.cases) {
      expect(scenario.concept.ar).toBeTruthy();
      expect(scenario.concept.en).toBeTruthy();
      for (const entry of scenario.journalEntries ?? []) {
        expect(isBalanced(entry)).toBe(true);
      }
    }
    expect(sectorPackage.cases[1].journalEntries).toBeUndefined();
    expect(sectorPackage.cases[2].journalEntries).toBeUndefined();
  });
});
