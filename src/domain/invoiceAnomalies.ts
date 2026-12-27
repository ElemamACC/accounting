export interface TrainingInvoice {
  id: string;
  supplier: string;
  invoiceNumber: string;
  amountMinor: number;
}

export interface InvoiceAnomalyResult {
  id: string;
  duplicateOf: string | null;
  exceedsUserThreshold: boolean;
}

export function detectInvoiceAnomalies(
  invoices: TrainingInvoice[],
  userSelectedThresholdMinor: number
): InvoiceAnomalyResult[] {
  if (!Number.isSafeInteger(userSelectedThresholdMinor) || userSelectedThresholdMinor < 0) {
    throw new RangeError('Threshold must be a non-negative integer minor-unit amount.');
  }
  const seen = new Map<string, string>();
  return invoices.map((invoice) => {
    if (!Number.isSafeInteger(invoice.amountMinor) || invoice.amountMinor < 0) {
      throw new RangeError('Invoice amounts must be non-negative integer minor units.');
    }
    const key = `${invoice.supplier.trim().toLocaleLowerCase()}\u0000${invoice.invoiceNumber.trim().toLocaleLowerCase()}`;
    const duplicateOf = seen.get(key) ?? null;
    if (!duplicateOf) seen.set(key, invoice.id);
    return {
      id: invoice.id,
      duplicateOf,
      exceedsUserThreshold: userSelectedThresholdMinor > 0 && invoice.amountMinor > userSelectedThresholdMinor
    };
  });
}
