import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { evaluateClosingChecklist } from '../src/domain/closing.js';
import {
  calculateWorkingCapitalMetrics,
  forecastCash,
  toCsvUtf8Bom
} from '../src/domain/treasury.js';

const checklist = JSON.parse(
  readFileSync(
    resolve(process.cwd(), 'public/content/closing-checklists.json'),
    'utf8'
  )
) as { monthly: { id: string; title: { ar: string; en: string } }[] };

describe('treasury forecast and period close', () => {
  it('matches the forecast and peak funding requirement', () => {
    const forecast = forecastCash({
      openingCashMinor: 20_000_000,
      minimumCashMinor: 10_000_000,
      periods: [
        { label: '1', receiptsMinor: 50_000_000, paymentsMinor: 65_000_000 },
        { label: '2', receiptsMinor: 45_000_000, paymentsMinor: 58_000_000 },
        { label: '3', receiptsMinor: 70_000_000, paymentsMinor: 50_000_000 }
      ]
    });
    expect(forecast.periods.map((period) => period.endingCashMinor)).toEqual([
      5_000_000,
      -8_000_000,
      12_000_000
    ]);
    expect(forecast.peakFundingRequiredMinor).toBe(18_000_000);
  });

  it('calculates the working-capital cycle and CSV BOM', () => {
    expect(
      calculateWorkingCapitalMetrics({
        annualRevenueMinor: 365_000_000,
        annualCostOfSalesMinor: 219_000_000,
        averageReceivablesMinor: 40_000_000,
        averageInventoryMinor: 30_000_000,
        averagePayablesMinor: 24_000_000,
        annualPurchasesMinor: 219_000_000
      })
    ).toEqual({
      daysSalesOutstanding: 40,
      daysInventoryOutstanding: 50,
      daysPayablesOutstanding: 40,
      cashConversionCycle: 50
    });
    expect(toCsvUtf8Bom([['Name', 'Value'], ['A, B', '1']])).toBe(
      '\uFEFFName,Value\r\n"A, B",1'
    );
  });

  it('tracks incomplete tasks and validates the bilingual close checklist', () => {
    expect(checklist.monthly).toHaveLength(6);
    for (const task of checklist.monthly) {
      expect(task.title.ar).toBeTruthy();
      expect(task.title.en).toBeTruthy();
    }
    expect(
      evaluateClosingChecklist([
        { id: 'cutoff', completed: true },
        { id: 'reconciliations', completed: false }
      ])
    ).toEqual({
      complete: false,
      incompleteTaskIds: ['reconciliations']
    });
  });
});
