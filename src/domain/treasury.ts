export interface CashForecastPeriod {
  label: string;
  receiptsMinor: number;
  paymentsMinor: number;
}

export interface CashForecastInput {
  openingCashMinor: number;
  minimumCashMinor: number;
  periods: CashForecastPeriod[];
}

export interface CashForecastPeriodResult extends CashForecastPeriod {
  endingCashMinor: number;
  fundingRequiredMinor: number;
}

export interface CashForecast {
  periods: CashForecastPeriodResult[];
  peakFundingRequiredMinor: number;
}

export function forecastCash(input: CashForecastInput): CashForecast {
  if (
    !Number.isSafeInteger(input.openingCashMinor) ||
    !Number.isSafeInteger(input.minimumCashMinor) ||
    input.openingCashMinor < 0 ||
    input.minimumCashMinor < 0 ||
    input.periods.some(
      (period) =>
        !period.label ||
        !Number.isSafeInteger(period.receiptsMinor) ||
        !Number.isSafeInteger(period.paymentsMinor) ||
        period.receiptsMinor < 0 ||
        period.paymentsMinor < 0
    )
  ) {
    throw new RangeError('Cash forecast inputs must be valid non-negative amounts.');
  }
  let cash = input.openingCashMinor;
  let peakFundingRequiredMinor = 0;
  const periods = input.periods.map((period) => {
    cash += period.receiptsMinor - period.paymentsMinor;
    const fundingRequiredMinor = Math.max(
      0,
      input.minimumCashMinor - cash
    );
    peakFundingRequiredMinor = Math.max(
      peakFundingRequiredMinor,
      fundingRequiredMinor
    );
    return { ...period, endingCashMinor: cash, fundingRequiredMinor };
  });
  return { periods, peakFundingRequiredMinor };
}

export interface WorkingCapitalInputs {
  annualRevenueMinor: number;
  annualCostOfSalesMinor: number;
  averageReceivablesMinor: number;
  averageInventoryMinor: number;
  averagePayablesMinor: number;
  annualPurchasesMinor: number;
  daysInYear?: number;
}

export interface WorkingCapitalMetrics {
  daysSalesOutstanding: number | null;
  daysInventoryOutstanding: number | null;
  daysPayablesOutstanding: number | null;
  cashConversionCycle: number | null;
}

function days(balance: number, annualFlow: number, yearDays: number): number | null {
  if (annualFlow === 0) return null;
  return Math.round((balance / annualFlow) * yearDays * 100) / 100;
}

export function calculateWorkingCapitalMetrics(
  input: WorkingCapitalInputs
): WorkingCapitalMetrics {
  const yearDays = input.daysInYear ?? 365;
  const values = [
    input.annualRevenueMinor,
    input.annualCostOfSalesMinor,
    input.averageReceivablesMinor,
    input.averageInventoryMinor,
    input.averagePayablesMinor,
    input.annualPurchasesMinor,
    yearDays
  ];
  if (
    values.some((value) => !Number.isSafeInteger(value) || value < 0) ||
    yearDays === 0
  ) {
    throw new RangeError('Working capital amounts and year days must be valid integers.');
  }
  const daysSalesOutstanding = days(
    input.averageReceivablesMinor,
    input.annualRevenueMinor,
    yearDays
  );
  const daysInventoryOutstanding = days(
    input.averageInventoryMinor,
    input.annualCostOfSalesMinor,
    yearDays
  );
  const daysPayablesOutstanding = days(
    input.averagePayablesMinor,
    input.annualPurchasesMinor,
    yearDays
  );
  return {
    daysSalesOutstanding,
    daysInventoryOutstanding,
    daysPayablesOutstanding,
    cashConversionCycle:
      daysSalesOutstanding === null ||
      daysInventoryOutstanding === null ||
      daysPayablesOutstanding === null
        ? null
        : Math.round(
            (daysSalesOutstanding +
              daysInventoryOutstanding -
              daysPayablesOutstanding) *
              100
          ) / 100
  };
}

export function toCsvUtf8Bom(rows: string[][]): string {
  const escape = (field: string): string =>
    /[",\r\n]/.test(field) ? `"${field.replaceAll('"', '""')}"` : field;
  return `\uFEFF${rows.map((row) => row.map(escape).join(',')).join('\r\n')}`;
}
