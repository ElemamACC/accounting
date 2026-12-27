export interface BankReconciliationInput {
  cashBookBalanceMinor: number;
  bouncedChequesMinor: number;
  bankFeesMinor: number;
  bankCreditNotesMinor: number;
  bankStatementBalanceMinor: number;
  depositsInTransitMinor: number;
  outstandingChequesMinor: number;
}

export interface BankReconciliationResult {
  adjustedCashBookMinor: number;
  adjustedBankStatementMinor: number;
  differenceMinor: number;
  reconciled: boolean;
}

export function reconcileBank(
  input: BankReconciliationInput
): BankReconciliationResult {
  if (
    Object.values(input).some((value) => !Number.isSafeInteger(value) || value < 0)
  ) {
    throw new RangeError('Bank reconciliation amounts must be non-negative integers.');
  }
  const adjustedCashBookMinor =
    input.cashBookBalanceMinor -
    input.bouncedChequesMinor -
    input.bankFeesMinor +
    input.bankCreditNotesMinor;
  const adjustedBankStatementMinor =
    input.bankStatementBalanceMinor +
    input.depositsInTransitMinor -
    input.outstandingChequesMinor;
  const differenceMinor = adjustedCashBookMinor - adjustedBankStatementMinor;
  return {
    adjustedCashBookMinor,
    adjustedBankStatementMinor,
    differenceMinor,
    reconciled: differenceMinor === 0
  };
}
