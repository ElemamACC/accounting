import { describe, expect, it } from 'vitest';
import { calculateAging } from '../src/domain/aging.js';
import { detectInvoiceAnomalies } from '../src/domain/invoiceAnomalies.js';
import { analyzePareto } from '../src/domain/pareto.js';

describe('financial data lab', () => {
  it('places receivables in exact aging bands by calendar days', () => {
    expect(calculateAging([
      { id: 'current', dueDate: '2026-04-20', outstandingAmountMinor: 100 },
      { id: 'first', dueDate: '2026-04-01', outstandingAmountMinor: 200 },
      { id: 'second', dueDate: '2026-03-01', outstandingAmountMinor: 300 },
      { id: 'third', dueDate: '2026-01-15', outstandingAmountMinor: 400 },
      { id: 'old', dueDate: '2025-12-01', outstandingAmountMinor: 500 }
    ], '2026-04-15')).toEqual([
      { id: 'current', count: 1, amountMinor: 100 },
      { id: 'days1To30', count: 1, amountMinor: 200 },
      { id: 'days31To60', count: 1, amountMinor: 300 },
      { id: 'days61To90', count: 1, amountMinor: 400 },
      { id: 'over90', count: 1, amountMinor: 500 }
    ]);
  });

  it('sorts positive and negative profit while calculating cumulative positive contribution', () => {
    expect(analyzePareto([
      { id: 'A', revenueMinor: 150_000, costMinor: 90_000 },
      { id: 'B', revenueMinor: 90_000, costMinor: 50_000 },
      { id: 'C', revenueMinor: 70_000, costMinor: 65_000 },
      { id: 'D', revenueMinor: 20_000, costMinor: 25_000 }
    ])).toEqual([
      { id: 'A', revenueMinor: 150_000, costMinor: 90_000, profitMinor: 60_000, cumulativePositiveProfitPercent: 57.14 },
      { id: 'B', revenueMinor: 90_000, costMinor: 50_000, profitMinor: 40_000, cumulativePositiveProfitPercent: 95.24 },
      { id: 'C', revenueMinor: 70_000, costMinor: 65_000, profitMinor: 5_000, cumulativePositiveProfitPercent: 100 },
      { id: 'D', revenueMinor: 20_000, costMinor: 25_000, profitMinor: -5_000, cumulativePositiveProfitPercent: 100 }
    ]);
  });

  it('flags exact duplicate references and amounts above the user-selected threshold', () => {
    expect(detectInvoiceAnomalies([
      { id: '1', supplier: 'North Co', invoiceNumber: 'A-1', amountMinor: 20_000 },
      { id: '2', supplier: ' north co ', invoiceNumber: 'a-1', amountMinor: 20_000 },
      { id: '3', supplier: 'South Co', invoiceNumber: 'B-9', amountMinor: 80_000 }
    ], 50_000)).toEqual([
      { id: '1', duplicateOf: null, exceedsUserThreshold: false },
      { id: '2', duplicateOf: '1', exceedsUserThreshold: false },
      { id: '3', duplicateOf: null, exceedsUserThreshold: true }
    ]);
  });
});
