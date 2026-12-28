import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { computeTrialBalance, isBalanced } from '../src/domain/engine.js';
import { buildFinancialStatementsFromEntries } from '../src/domain/statements.js';
import { validateProjectPackage } from '../src/domain/schemas.js';
import type { AccountDef, JournalLine, ProjectPackage } from '../src/domain/types.js';

const projectFiles = [
  'project-service-01.json',
  'project-merchandising-01.json',
  'project-manufacturing-01.json'
];

const expectedCashChanges: Record<string, number> = {
  'project-service-01.json': 52000000,
  'project-merchandising-01.json': 52000000,
  'project-manufacturing-01.json': 67700000
};

function projectJournalEntries(project: ProjectPackage): JournalLine[][] {
  return project.steps
    .filter(
      (step) =>
        step.stage !== 'setup' &&
        step.stage !== 'document' &&
        step.stage !== 'statements'
    )
    .map((step) => step.expected.lines);
}

function cashAccountCodes(accounts: AccountDef[]): Set<string> {
  const markedCashAccounts = accounts.filter((account) => account.isCash);
  const hasStandardCashAccount = accounts.some(
    (account) =>
      account.fsLine === 'current_asset' &&
      (account.code === '1010' || account.code === '1020')
  );
  return new Set(
    (markedCashAccounts.length > 0
      ? markedCashAccounts
      : accounts.filter(
          (account) =>
            account.fsLine === 'current_asset' &&
            (account.code === '1010' ||
              account.code === '1020' ||
              (account.code === '1110' && !hasStandardCashAccount))
        )
      )
      .map((account) => account.code)
  );
}

function actualCashChange(entries: JournalLine[][], cashCodes: Set<string>): number {
  return entries.reduce(
    (total, entry) =>
      total +
      entry.reduce(
        (change, line) =>
          change +
          (cashCodes.has(line.account)
            ? line.side === 'debit'
              ? line.amount
              : -line.amount
            : 0),
        0
      ),
    0
  );
}

describe('Cash flow statement reconciliation', () => {
  it.each(projectFiles)('%s has balanced statements and reconciled cash flows', (file) => {
    const rawProject: unknown = JSON.parse(
      readFileSync(resolve(process.cwd(), 'public/content', file), 'utf-8')
    );
    const validation = validateProjectPackage(rawProject);
    expect(validation.ok).toBe(true);
    if (!validation.ok) return;

    const project = validation.data;
    const entries = projectJournalEntries(project);
    expect(entries.every(isBalanced)).toBe(true);

    const trialBalance = computeTrialBalance(project.accounts, entries);
    const statements = buildFinancialStatementsFromEntries(project.accounts, entries);
    const cashChange = actualCashChange(entries, cashAccountCodes(project.accounts));

    expect(trialBalance.balanced).toBe(true);
    expect(statements.totalTrialDebit).toBe(statements.totalTrialCredit);
    expect(statements.balanceSheet.isBalanced).toBe(true);
    expect(statements.balanceSheet.totalAssets).toBe(
      statements.balanceSheet.totalLiabilitiesAndEquity
    );
    expect(statements.cashFlowStatement.direct.netCashChange).toBe(cashChange);
    expect(statements.cashFlowStatement.indirect.netCashChange).toBe(cashChange);
    expect(cashChange).toBe(expectedCashChanges[file]);
    expect(statements.cashFlowStatement.direct.operatingCashFlow).toBe(
      statements.cashFlowStatement.indirect.operatingCashFlow
    );
    const wc = statements.cashFlowStatement.indirect.workingCapitalDetails;
    const wcSum =
      wc.receivablesChange +
      wc.inventoryChange +
      wc.prepaymentsChange +
      wc.payablesAndAccrualsChange +
      wc.unearnedRevenueChange;
    expect(wcSum).toBe(statements.cashFlowStatement.indirect.workingCapitalAdjustments);
    expect(statements.cashFlowStatement.direct.netCashChange).toBe(
      statements.cashFlowStatement.indirect.netCashChange
    );
  });
});
