export interface ProfitCategory {
  id: string;
  revenueMinor: number;
  costMinor: number;
}

export interface ParetoResult {
  id: string;
  revenueMinor: number;
  costMinor: number;
  profitMinor: number;
  cumulativePositiveProfitPercent: number;
}

export function analyzePareto(categories: ProfitCategory[]): ParetoResult[] {
  const results = categories.map((item) => {
    if (!Number.isSafeInteger(item.revenueMinor) || !Number.isSafeInteger(item.costMinor)) {
      throw new RangeError('Revenue and cost must be integer minor units.');
    }
    return {
      id: item.id,
      revenueMinor: item.revenueMinor,
      costMinor: item.costMinor,
      profitMinor: item.revenueMinor - item.costMinor,
      cumulativePositiveProfitPercent: 0
    };
  }).sort((a, b) => b.profitMinor - a.profitMinor || a.id.localeCompare(b.id));
  const positiveTotal = results.reduce((sum, item) => sum + Math.max(item.profitMinor, 0), 0);
  let cumulativePositiveProfit = 0;
  for (const item of results) {
    cumulativePositiveProfit += Math.max(item.profitMinor, 0);
    item.cumulativePositiveProfitPercent =
      positiveTotal === 0 ? 0 : Math.round((cumulativePositiveProfit / positiveTotal) * 10_000) / 100;
  }
  return results;
}
