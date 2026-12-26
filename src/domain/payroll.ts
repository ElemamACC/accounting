function roundHalfUp(value: number): number {
  return Math.sign(value) * Math.floor(Math.abs(value) + 0.5);
}

export interface PayrollInput {
  grossPayMinor: number;
  employeeContributionBps: number;
  incomeTaxAfterContributionBps: number;
  employerContributionBps: number;
}

export interface PayrollResult {
  employeeContributionMinor: number;
  taxablePayMinor: number;
  incomeTaxMinor: number;
  netPayMinor: number;
  employerContributionMinor: number;
  totalEmployerCostMinor: number;
}

export function calculatePayroll(input: PayrollInput): PayrollResult {
  if (
    Object.values(input).some((value) => !Number.isSafeInteger(value) || value < 0) ||
    input.employeeContributionBps > 10_000 ||
    input.incomeTaxAfterContributionBps > 10_000 ||
    input.employerContributionBps > 10_000
  ) {
    throw new RangeError('Payroll inputs must be valid integers and rates.');
  }
  const employeeContributionMinor = roundHalfUp(
    (input.grossPayMinor * input.employeeContributionBps) / 10_000
  );
  const taxablePayMinor = input.grossPayMinor - employeeContributionMinor;
  const incomeTaxMinor = roundHalfUp(
    (taxablePayMinor * input.incomeTaxAfterContributionBps) / 10_000
  );
  const netPayMinor = input.grossPayMinor - employeeContributionMinor - incomeTaxMinor;
  const employerContributionMinor = roundHalfUp(
    (input.grossPayMinor * input.employerContributionBps) / 10_000
  );
  return {
    employeeContributionMinor,
    taxablePayMinor,
    incomeTaxMinor,
    netPayMinor,
    employerContributionMinor,
    totalEmployerCostMinor: input.grossPayMinor + employerContributionMinor
  };
}
