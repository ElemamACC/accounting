import { checkedMinor } from './money.js';
function roundHalfUp(value: number): number {
  return Math.sign(value) * Math.floor(Math.abs(value) + 0.5);
}

export interface InvestmentMetrics {
  netPresentValueMinor: number;
  internalRateOfReturnPercent: number | null;
  profitabilityIndex: number | null;
  paybackYears: number | null;
  discountedPaybackYears: number | null;
}

function presentValue(
  cashFlowsMinor: number[],
  rate: number
): number {
  return cashFlowsMinor.reduce(
    (sum, cashFlow, index) => sum + cashFlow / (1 + rate) ** (index + 1),
    0
  );
}

function calculateIrr(
  initialInvestmentMinor: number,
  cashFlowsMinor: number[]
): number | null {
  const npvAtRate = (rate: number): number =>
    -initialInvestmentMinor + presentValue(cashFlowsMinor, rate);
  let low = -0.9999;
  let high = 10;
  let lowValue = npvAtRate(low);
  let highValue = npvAtRate(high);
  if (lowValue * highValue > 0) return null;
  for (let iteration = 0; iteration < 160; iteration += 1) {
    const middle = (low + high) / 2;
    const middleValue = npvAtRate(middle);
    if (Math.abs(middleValue) < 0.0001) {
      low = middle;
      high = middle;
      break;
    }
    if ((middleValue > 0) === (lowValue > 0)) {
      low = middle;
      lowValue = middleValue;
    } else {
      high = middle;
      highValue = middleValue;
    }
  }
  return Math.round(((low + high) / 2) * 10_000) / 100;
}

function payback(
  initialInvestmentMinor: number,
  cashFlowsMinor: number[],
  rate: number
): number | null {
  let recovered = 0;
  for (let index = 0; index < cashFlowsMinor.length; index += 1) {
    const flow =
      rate === 0
        ? cashFlowsMinor[index]!
        : cashFlowsMinor[index]! / (1 + rate) ** (index + 1);
    if (recovered + flow >= initialInvestmentMinor) {
      if (flow <= 0) return null;
      return index + (initialInvestmentMinor - recovered) / flow;
    }
    recovered += flow;
  }
  return null;
}

export function calculateInvestmentMetrics(
  initialInvestmentMinor: number,
  cashFlowsMinor: number[],
  discountRateBps: number
): InvestmentMetrics {
  if (
    !Number.isSafeInteger(initialInvestmentMinor) ||
    !Number.isSafeInteger(discountRateBps) ||
    initialInvestmentMinor <= 0 ||
    discountRateBps < 0 ||
    cashFlowsMinor.length === 0 ||
    cashFlowsMinor.some(
      (flow) => !Number.isSafeInteger(flow)
    )
  ) {
    throw new RangeError('Investment inputs must be non-negative integer minor units.');
  }

  if (cashFlowsMinor.length > 1000 || discountRateBps > 1000000) throw new RangeError('Investment horizon or rate too large');
  const rate = discountRateBps / 10_000;
  const base = BigInt(10000 + discountRateBps);
  const denom = base ** BigInt(cashFlowsMinor.length);
  let npv = -BigInt(initialInvestmentMinor) * denom;
  cashFlowsMinor.forEach((flow,i) => { npv += BigInt(flow) * 10000n ** BigInt(i+1) * base ** BigInt(cashFlowsMinor.length-i-1); });
  const npvMinor = checkedMinor((npv < 0n ? -1n : 1n) * ((2n * (npv < 0n ? -npv : npv) + denom) / (2n*denom)));
  const signs = [-initialInvestmentMinor].concat(cashFlowsMinor).filter(n=>n!==0).map(Math.sign);
  const changes = signs.filter((n,i) => i>0 && n !== signs[i-1]).length;
  const discountedInflows = presentValue(cashFlowsMinor, rate);
  return {
    netPresentValueMinor:
      npvMinor,
    internalRateOfReturnPercent: changes === 1 ? calculateIrr(
      initialInvestmentMinor,
      cashFlowsMinor
    ) : null,
    profitabilityIndex: Math.round(
      (discountedInflows / initialInvestmentMinor) * 100
    ) / 100,
    paybackYears: payback(initialInvestmentMinor, cashFlowsMinor, 0),
    discountedPaybackYears: payback(
      initialInvestmentMinor,
      cashFlowsMinor,
      rate
    )
  };
}