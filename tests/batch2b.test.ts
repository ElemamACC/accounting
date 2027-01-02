import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  computeTrialBalance,
  expectedBucketForAccount,
  generateExpectedClosingLines,
  gradeStatementsStep
} from '../src/domain/engine.js';
import {
  IFRS18_AND_SMES_NOTE,
  buildFinancialStatementsFromEntries
} from '../src/domain/statements.js';
import { validateProjectPackage } from '../src/domain/schemas.js';
import type { AccountDef, JournalLine, ProjectPackage } from '../src/domain/types.js';

const rawProject = JSON.parse(
  readFileSync(resolve(process.cwd(), 'public/content/project-service-01.json'), 'utf-8')
);

describe('Batch 2B: IFRS 18 Financial Statements, Cash Flows & Closing Entries', () => {
  it('validates project v2.1.0 with statements stage and IFRS 18 / SMEs note', () => {
    const res = validateProjectPackage(rawProject);
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.data.version).toBe('2.1.0');
    const stmtSteps = res.data.steps.filter((s) => s.stage === 'statements');
    expect(stmtSteps).toHaveLength(1);
    expect(IFRS18_AND_SMES_NOTE.en).toContain('IFRS 18');
    expect(IFRS18_AND_SMES_NOTE.en).toContain('IFRS for SMEs');
    expect(IFRS18_AND_SMES_NOTE.ar).toContain('IFRS 18');
  });

  it('computes IFRS 18 profit/loss, balance sheet, equity changes, and cash flows on project-service-01', () => {
    const project = rawProject as ProjectPackage;
    const priorEntries = project.steps
      .filter((s) => s.stage !== 'setup' && s.stage !== 'document' && s.stage !== 'statements')
      .map((s) => s.expected.lines);

    const fs = buildFinancialStatementsFromEntries(project.accounts, priorEntries);
    expect(fs.incomeStatement.operatingProfit).toBe(9950000);
    expect(fs.incomeStatement.profitBeforeFinancingAndTax).toBe(9950000);
    expect(fs.incomeStatement.netIncome).toBe(9950000);

    expect(fs.balanceSheet.totalAssets).toBe(76950000);
    expect(fs.balanceSheet.totalLiabilitiesAndEquity).toBe(76950000);
    expect(fs.balanceSheet.isBalanced).toBe(true);

    expect(fs.equityStatement.openingCapital).toBe(50000000);
    expect(fs.equityStatement.endingRetainedEarnings).toBe(9950000);
    expect(fs.equityStatement.endingTotalEquity).toBe(59950000);

    expect(fs.cashFlowStatement.direct.netCashChange).toBe(52000000);
    expect(fs.cashFlowStatement.indirect.operatingProfit).toBe(9950000);
    expect(fs.cashFlowStatement.indirect.netCashChange).toBe(52000000);
  });

  it('closes temporary accounts via 3900 to 3200 and zeros out revenues and expenses', () => {
    const project = rawProject as ProjectPackage;
    const priorEntries = project.steps
      .filter((s) => s.stage !== 'setup' && s.stage !== 'document' && s.stage !== 'statements')
      .map((s) => s.expected.lines);

    const closingLines = generateExpectedClosingLines(
      project.accounts,
      priorEntries,
      '3900',
      '3200'
    );
    expect(closingLines.length).toBeGreaterThan(0);

    const postClosingTb = computeTrialBalance(project.accounts, [
      ...priorEntries,
      closingLines
    ]);
    expect(postClosingTb.balanced).toBe(true);
    expect(postClosingTb.totalDebit).toBe(postClosingTb.totalCredit);

    const nonZeroTempAccounts = postClosingTb.rows.filter(
      (r) =>
        (r.netDebit !== 0 || r.netCredit !== 0) &&
        (r.account.class === 'revenue' ||
          r.account.class === 'expense' ||
          r.account.fsLine === 'income_summary')
    );
    expect(nonZeroTempAccounts).toHaveLength(0);

    const retainedRow = postClosingTb.rows.find((r) => r.account.code === '3200');
    expect(retainedRow?.netCredit).toBe(9950000);

    const tbBeforeClose = computeTrialBalance(project.accounts, priorEntries);
    const activeAccounts = tbBeforeClose.rows
      .map((r) => r.account)
      .filter((a) => a.fsLine !== 'income_summary');

    const grade = gradeStatementsStep(project.accounts, priorEntries, {
      kind: 'statements',
      classifications: activeAccounts.map((a) => ({
        code: a.code,
        bucket: expectedBucketForAccount(a)
      })),
      closingLines
    });
    expect(grade.score).toBe(100);
    expect(grade.passed).toBe(true);
  });

  it('verifies plan benchmark scenario: profit 3850, assets 24000, OCF -2100, ICF -6000, FCF 20000, post-close TB 24100', () => {
    const benchmarkAccounts: AccountDef[] = [
      { code: '1110', isCash:true, name: { ar: 'المصرف', en: 'Bank' }, class: 'asset', normalSide: 'debit', contra: false, fsLine: 'current_asset', ifrs18Category: 'none' },
      { code: '1120', name: { ar: 'ذمم مدينة', en: 'Receivables' }, class: 'asset', normalSide: 'debit', contra: false, fsLine: 'current_asset', ifrs18Category: 'none' },
      { code: '1140', name: { ar: 'إيجار مقدم', en: 'Prepaid Rent' }, class: 'asset', normalSide: 'debit', contra: false, fsLine: 'current_asset', ifrs18Category: 'none' },
      { code: '1510', name: { ar: 'معدات', en: 'Equipment' }, class: 'asset', normalSide: 'debit', contra: false, fsLine: 'non_current_asset', ifrs18Category: 'none' },
      { code: '1590', name: { ar: 'مجمع إهلاك', en: 'Accum Dep' }, class: 'asset', normalSide: 'credit', contra: true, fsLine: 'contra_asset', ifrs18Category: 'none' },
      { code: '2120', name: { ar: 'مستحقات', en: 'Accrued Liab' }, class: 'liability', normalSide: 'credit', contra: false, fsLine: 'current_liability', ifrs18Category: 'none' },
      { code: '3100', name: { ar: 'رأس المال', en: 'Capital' }, class: 'equity', normalSide: 'credit', contra: false, fsLine: 'equity', ifrs18Category: 'none' },
      { code: '3200', name: { ar: 'أرباح مبقاة', en: 'Retained Earnings' }, class: 'equity', normalSide: 'credit', contra: false, fsLine: 'equity', ifrs18Category: 'none' },
      { code: '3900', name: { ar: 'ملخص الدخل', en: 'Income Summary' }, class: 'equity', normalSide: 'credit', contra: false, fsLine: 'income_summary', ifrs18Category: 'none' },
      { code: '4100', name: { ar: 'إيراد خدمات', en: 'Service Revenue' }, class: 'revenue', normalSide: 'credit', contra: false, fsLine: 'revenue', ifrs18Category: 'operating' },
      { code: '5100', name: { ar: 'رواتب', en: 'Salaries' }, class: 'expense', normalSide: 'debit', contra: false, fsLine: 'expense', ifrs18Category: 'operating' },
      { code: '5200', name: { ar: 'إيجار', en: 'Rent' }, class: 'expense', normalSide: 'debit', contra: false, fsLine: 'expense', ifrs18Category: 'operating' },
      { code: '5300', name: { ar: 'إهلاك', en: 'Depreciation' }, class: 'expense', normalSide: 'debit', contra: false, fsLine: 'expense', ifrs18Category: 'operating' },
      { code: '5400', name: { ar: 'كهرباء', en: 'Electricity' }, class: 'expense', normalSide: 'debit', contra: false, fsLine: 'expense', ifrs18Category: 'operating' }
    ];

    const entries: JournalLine[][] = [
      [{ account: '1110', side: 'debit', amount: 20000000 }, { account: '3100', side: 'credit', amount: 20000000 }],
      [{ account: '1510', side: 'debit', amount: 6000000 }, { account: '1110', side: 'credit', amount: 6000000 }],
      [{ account: '1140', side: 'debit', amount: 2400000 }, { account: '1110', side: 'credit', amount: 2400000 }],
      [{ account: '1120', side: 'debit', amount: 3500000 }, { account: '4100', side: 'credit', amount: 3500000 }],
      [{ account: '1110', side: 'debit', amount: 1500000 }, { account: '1120', side: 'debit', amount: 500000 }, { account: '4100', side: 'credit', amount: 2000000 }],
      [{ account: '5100', side: 'debit', amount: 1200000 }, { account: '1110', side: 'credit', amount: 1200000 }],
      [{ account: '5200', side: 'debit', amount: 200000 }, { account: '1140', side: 'credit', amount: 200000 }],
      [{ account: '5300', side: 'debit', amount: 100000 }, { account: '1590', side: 'credit', amount: 100000 }],
      [{ account: '5400', side: 'debit', amount: 150000 }, { account: '2120', side: 'credit', amount: 150000 }]
    ];

    const fs = buildFinancialStatementsFromEntries(benchmarkAccounts, entries);
    expect(fs.incomeStatement.operatingProfit).toBe(3850000);
    expect(fs.balanceSheet.totalAssets).toBe(24000000);
    expect(fs.cashFlowStatement.direct.operatingCashFlow).toBe(-2100000);
    expect(fs.cashFlowStatement.indirect.operatingCashFlow).toBe(-2100000);
    expect(fs.cashFlowStatement.direct.investingCashFlow).toBe(-6000000);
    expect(fs.cashFlowStatement.direct.financingCashFlow).toBe(20000000);
    expect(fs.cashFlowStatement.direct.netCashChange).toBe(11900000);

    const closing = generateExpectedClosingLines(benchmarkAccounts, entries, '3900', '3200');
    const postTb = computeTrialBalance(benchmarkAccounts, [...entries, closing]);
    expect(postTb.balanced).toBe(true);
    expect(postTb.totalDebit).toBe(24100000);
    expect(postTb.totalCredit).toBe(24100000);
  });
});