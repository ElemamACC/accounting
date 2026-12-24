import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  computeTrialBalance,
  evaluateOverallProficiency,
  expectedBucketForAccount,
  generateExpectedClosingLines,
  gradeStatementsStep
} from '../src/domain/engine.js';
import { buildFinancialStatementsFromEntries } from '../src/domain/statements.js';
import { validateProjectPackage } from '../src/domain/schemas.js';
import type { AttemptRecord, ProjectPackage } from '../src/domain/types.js';

const rawMerch = JSON.parse(
  readFileSync(resolve(process.cwd(), 'public/content/project-merchandising-01.json'), 'utf-8')
);
const rawMfg = JSON.parse(
  readFileSync(resolve(process.cwd(), 'public/content/project-manufacturing-01.json'), 'utf-8')
);

function makeExamAttempt(id: string, projectId: string, score: number): AttemptRecord {
  return {
    schemaVersion: 1,
    attemptId: id,
    projectId,
    projectVersion: '2.0.0',
    rubricVersion: '2.2.0',
    mode: 'exam',
    status: 'completed',
    startedAt: '2026-02-01T10:00:00Z',
    updatedAt: '2026-02-01T11:00:00Z',
    answers: [],
    finalScore: score
  };
}

describe('Batch 2C: Merchandising & Manufacturing Projects + 3-Project Level Gate', () => {
  it('validates merchandising-01 package, generates balanced IFRS 18 statements, and closes accounts cleanly', () => {
    const valid = validateProjectPackage(rawMerch);
    expect(valid.ok).toBe(true);
    if (!valid.ok) return;

    const project = valid.data as ProjectPackage;
    expect(project.steps.length).toBeGreaterThanOrEqual(15);
    expect(project.steps.length).toBeLessThanOrEqual(25);

    const journalEntries = project.steps
      .filter((s) => s.stage !== 'setup' && s.stage !== 'document' && s.stage !== 'statements')
      .map((s) => s.expected.lines);

    const fs = buildFinancialStatementsFromEntries(project.accounts, journalEntries);
    expect(fs.incomeStatement.operatingProfit).toBe(6480000);
    expect(fs.incomeStatement.netIncome).toBe(6480000);
    expect(fs.balanceSheet.totalAssets).toBe(74480000);
    expect(fs.balanceSheet.totalLiabilitiesAndEquity).toBe(74480000);
    expect(fs.balanceSheet.isBalanced).toBe(true);

    const closing = generateExpectedClosingLines(project.accounts, journalEntries, '3900', '3200');
    const postTb = computeTrialBalance(project.accounts, [...journalEntries, closing]);
    expect(postTb.balanced).toBe(true);

    const tbBefore = computeTrialBalance(project.accounts, journalEntries);
    const activeAccounts = tbBefore.rows
      .map((r) => r.account)
      .filter((a) => a.fsLine !== 'income_summary');

    const grade = gradeStatementsStep(project.accounts, journalEntries, {
      kind: 'statements',
      classifications: activeAccounts.map((a) => ({
        code: a.code,
        bucket: expectedBucketForAccount(a)
      })),
      closingLines: closing
    });
    expect(grade.score).toBe(100);
    expect(grade.passed).toBe(true);
  });

  it('validates manufacturing-01 package, generates balanced IFRS 18 statements, and closes accounts cleanly', () => {
    const valid = validateProjectPackage(rawMfg);
    expect(valid.ok).toBe(true);
    if (!valid.ok) return;

    const project = valid.data as ProjectPackage;
    expect(project.steps.length).toBeGreaterThanOrEqual(15);
    expect(project.steps.length).toBeLessThanOrEqual(25);

    const journalEntries = project.steps
      .filter((s) => s.stage !== 'setup' && s.stage !== 'document' && s.stage !== 'statements')
      .map((s) => s.expected.lines);

    const fs = buildFinancialStatementsFromEntries(project.accounts, journalEntries);
    expect(fs.incomeStatement.operatingProfit).toBe(8500000);
    expect(fs.incomeStatement.netIncome).toBe(8500000);
    expect(fs.balanceSheet.totalAssets).toBe(133500000);
    expect(fs.balanceSheet.totalLiabilitiesAndEquity).toBe(133500000);
    expect(fs.balanceSheet.isBalanced).toBe(true);

    const closing = generateExpectedClosingLines(project.accounts, journalEntries, '3900', '3200');
    const postTb = computeTrialBalance(project.accounts, [...journalEntries, closing]);
    expect(postTb.balanced).toBe(true);

    const tbBefore = computeTrialBalance(project.accounts, journalEntries);
    const activeAccounts = tbBefore.rows
      .map((r) => r.account)
      .filter((a) => a.fsLine !== 'income_summary');

    const grade = gradeStatementsStep(project.accounts, journalEntries, {
      kind: 'statements',
      classifications: activeAccounts.map((a) => ({
        code: a.code,
        bucket: expectedBucketForAccount(a)
      })),
      closingLines: closing
    });
    expect(grade.score).toBe(100);
    expect(grade.passed).toBe(true);
  });

  it('requires 3 distinct completed projects in exam mode before granting an overall proficiency level', () => {
    const twoProjects = [
      makeExamAttempt('a1', 'service-01', 90),
      makeExamAttempt('a2', 'service-01', 95),
      makeExamAttempt('a3', 'merchandising-01', 85)
    ];
    const notYet = evaluateOverallProficiency(twoProjects, 3);
    expect(notYet.eligible).toBe(false);
    expect(notYet.completedDistinctProjects).toBe(2);
    expect(notYet.level).toBeNull();

    const threeProjects = [
      ...twoProjects,
      makeExamAttempt('a4', 'manufacturing-01', 90)
    ];
    const ready = evaluateOverallProficiency(threeProjects, 3);
    expect(ready.eligible).toBe(true);
    expect(ready.completedDistinctProjects).toBe(3);
    expect(ready.averageScore).toBe(90);
    expect(ready.level).toBe('excellent');
  });
});
