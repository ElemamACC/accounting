export interface AgingInvoice {
  id: string;
  dueDate: string;
  outstandingAmountMinor: number;
}

export type AgingBucketId = 'current' | 'days1To30' | 'days31To60' | 'days61To90' | 'over90';

export interface AgingBucket {
  id: AgingBucketId;
  count: number;
  amountMinor: number;
}

const BUCKETS: { id: AgingBucketId; min: number; max: number }[] = [
  { id: 'current', min: Number.NEGATIVE_INFINITY, max: 0 },
  { id: 'days1To30', min: 1, max: 30 },
  { id: 'days31To60', min: 31, max: 60 },
  { id: 'days61To90', min: 61, max: 90 },
  { id: 'over90', min: 91, max: Number.POSITIVE_INFINITY }
];

export function calculateAging(invoices: AgingInvoice[], asOfDate: string): AgingBucket[] {
  const asOf = parseDate(asOfDate);
  const output = BUCKETS.map((bucket) => ({ id: bucket.id, count: 0, amountMinor: 0 }));
  for (const invoice of invoices) {
    if (!Number.isSafeInteger(invoice.outstandingAmountMinor) || invoice.outstandingAmountMinor < 0) {
      throw new RangeError('Outstanding amounts must be non-negative minor units.');
    }
    const overdueDays = Math.floor((asOf - parseDate(invoice.dueDate)) / 86_400_000);
    const bucketIndex = BUCKETS.findIndex((bucket) => overdueDays >= bucket.min && overdueDays <= bucket.max);
    const bucket = output[bucketIndex];
    if (!bucket) throw new RangeError('Could not classify invoice due date.');
    bucket.count++;
    bucket.amountMinor += invoice.outstandingAmountMinor;
  }
  return output;
}

function parseDate(value: string): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new TypeError('Dates must use YYYY-MM-DD.');
  const [year, month, day] = value.split('-').map(Number);
  const time = Date.UTC(year!, month! - 1, day!);
  const date = new Date(time);
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month! - 1 || date.getUTCDate() !== day) {
    throw new TypeError('Date is invalid.');
  }
  return time;
}
