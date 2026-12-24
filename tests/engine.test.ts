import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  classifyProficiency,
  computeFinancialStatements,
  computeTrialBalance,
  gradeDocumentStep,
  gradeJournalStep
} from '../src/domain/engine.js';
import {
  validateAttemptRecord,
  validateBackupPackage,
  validateProjectPackage
} from '../src/domain/schemas.js';
import type { ProjectPackage } from '../src/domain/types.js';

const rawProject = JSON.parse(
  readFileSync(resolve(process.cwd(), 'public/content/project-service-01.json'), 'utf-8')
);

describe('Batch 1A: Project Schema & Accounting Engine', () => {
  it('validates the flagship service project package cleanly', () => {
    const res = validateProjectPackage(rawProject);
    expect(res.ok).toBe(true);
  });

  it('rejects malformed or unbalanced project data', () => {
    const broken = structuredClone(rawProject);
    const firstJournalStep = broken.steps.find(
      (s: { stage: string }) => s.stage === 'journal'
    );
    firstJournalStep.expected.lines[0].amount = 999;
    const res = validateProjectPackage(broken);
    expect(res.ok).toBe(false);
  });

  it('grades exact and reversed-order journal lines as 100%', () => {
    const project = rawProject as ProjectPackage;
    const step2 = project.steps.find((s) => s.id === 'step-02')!;

    const exact = gradeJournalStep(step2, {
      kind: 'journal',
      lines: step2.expected.lines
    });
    expect(exact.score).toBe(100);
    expect(exact.passed).toBe(true);

    const reordered = gradeJournalStep(step2, {
      kind: 'journal',
      lines: [...step2.expected.lines].reverse()
    });
    expect(reordered.score).toBe(100);
    expect(reordered.passed).toBe(true);
  });

  it('gives partial score for partially correct entries and 0 for empty', () => {
    const project = rawProject as ProjectPackage;
    const step1 = project.steps.find((s) => s.id === 'step-01')!;

    const empty = gradeJournalStep(step1, { kind: 'journal', lines: [] });
    expect(empty.score).toBe(0);

    const wrongAmount = gradeJournalStep(step1, {
      kind: 'journal',
      lines: [
        { account: '1020', side: 'debit', amount: 40000000 },
        { account: '3010', side: 'credit', amount: 40000000 }
      ]
    });
    expect(wrongAmount.score).toBeGreaterThan(0);
    expect(wrongAmount.score).toBeLessThan(100);
    expect(wrongAmount.passed).toBe(false);
  });

  it('grades document inspection steps accurately', () => {
    const project = rawProject as ProjectPackage;
    const validDoc = project.documents[0]!;
    const invalidDoc = project.documents[2]!;

    expect(
      gradeDocumentStep(validDoc, { kind: 'document', decision: 'accept', reasons: [] }).score
    ).toBe(100);

    expect(
      gradeDocumentStep(invalidDoc, { kind: 'document', decision: 'accept', reasons: [] }).score
    ).toBe(0);

    expect(
      gradeDocumentStep(invalidDoc, {
        kind: 'document',
        decision: 'reject',
        reasons: ['INVALID_DATE', 'WRONG_RECIPIENT', 'MISSING_STAMP', 'INVALID_TAX_NO']
      }).score
    ).toBe(100);
  });

  it('computes balanced trial balance and IFRS 18 financial statements across all steps', () => {
    const project = rawProject as ProjectPackage;
    const allEntries = project.steps.map((s) => s.expected.lines);

    const tb = computeTrialBalance(project.accounts, allEntries);
    expect(tb.balanced).toBe(true);
    expect(tb.totalDebit).toBe(tb.totalCredit);

    const fs = computeFinancialStatements(project.accounts, allEntries);
    expect(fs.operatingIncome).toBe(9950000); // 18,000,000 rev - 8,050,000 exp
    expect(fs.netIncome).toBe(9950000);
    expect(fs.balanceSheetBalanced).toBe(true);
    expect(fs.totalAssets).toBe(fs.totalLiabilities + fs.totalEquity);
  });

  it('validates attempt and backup schemas', () => {
    const attemptRes = validateAttemptRecord({
      schemaVersion: 1,
      attemptId: 'att-1',
      projectId: 'service-01',
      projectVersion: '1.0.0',
      rubricVersion: '1.0.0',
      mode: 'practice',
      status: 'completed',
      startedAt: '2026-01-01T10:00:00Z',
      updatedAt: '2026-01-01T10:30:00Z',
      answers: [],
      finalScore: 95
    });
    expect(attemptRes.ok).toBe(true);

    const backupRes = validateBackupPackage({
      app: 'accounting-trainer-pwa',
      schemaVersion: 1,
      exportedAt: '2026-01-01T11:00:00Z',
      attempts: [],
      settings: { lang: 'ar', displayCurrency: 'LYD', decimalPlaces: 3 }
    });
    expect(backupRes.ok).toBe(true);

    expect(classifyProficiency(92)).toBe('excellent');
    expect(classifyProficiency(45)).toBe('beginner');
  });
});
