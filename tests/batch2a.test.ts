import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  computeFinancialStatements,
  computeTrialBalance,
  computeWeightedAttemptScore,
  gradeDocumentStep,
  gradeSetupStep
} from '../src/domain/engine.js';
import {
  validateAttemptRecord,
  validateProjectPackage
} from '../src/domain/schemas.js';
import type { ProjectPackage, StepAnswer } from '../src/domain/types.js';

const rawProject = JSON.parse(
  readFileSync(resolve(process.cwd(), 'public/content/project-service-01.json'), 'utf-8')
);

describe('Batch 2A: Chart Setup, Document Inspection & Backward Compatibility', () => {
  it('validates v2.0.0 project package with setup and document stages', () => {
    const res = validateProjectPackage(rawProject);
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.data.version).toBe('2.0.0');
    const setupSteps = res.data.steps.filter((s) => s.stage === 'setup');
    const docSteps = res.data.steps.filter((s) => s.stage === 'document');
    expect(setupSteps).toHaveLength(1);
    expect(docSteps.length).toBeGreaterThanOrEqual(3);
  });

  it('grades chart of accounts setup classification accurately', () => {
    const project = rawProject as ProjectPackage;

    const perfect = gradeSetupStep(project.accounts, {
      kind: 'setup',
      classifications: project.accounts.map((a) => ({
        code: a.code,
        class: a.class,
        normalSide: a.normalSide
      }))
    });
    expect(perfect.score).toBe(100);
    expect(perfect.passed).toBe(true);

    const partial = gradeSetupStep(project.accounts, {
      kind: 'setup',
      classifications: project.accounts.map((a, idx) => ({
        code: a.code,
        class: idx === 0 ? 'expense' : a.class,
        normalSide: a.normalSide
      }))
    });
    expect(partial.score).toBeGreaterThan(0);
    expect(partial.score).toBeLessThan(100);
    expect(partial.passed).toBe(false);
  });

  it('rejects defective documents doc-03, doc-09, and doc-10 with exact reasons and no journal lines', () => {
    const project = rawProject as ProjectPackage;

    const doc03 = project.documents.find((d) => d.id === 'doc-03')!;
    expect(
      gradeDocumentStep(doc03, {
        kind: 'document',
        decision: 'reject',
        reasons: ['INVALID_DATE', 'WRONG_RECIPIENT', 'MISSING_STAMP', 'INVALID_TAX_NO']
      }).score
    ).toBe(100);

    const doc09 = project.documents.find((d) => d.id === 'doc-09')!;
    const stepDoc09 = project.steps.find((s) => s.documentId === 'doc-09')!;
    expect(stepDoc09.expected.lines).toHaveLength(0);
    expect(
      gradeDocumentStep(doc09, {
        kind: 'document',
        decision: 'reject',
        reasons: ['MISSING_STAMP']
      }).score
    ).toBe(100);

    const doc10 = project.documents.find((d) => d.id === 'doc-10')!;
    const stepDoc10 = project.steps.find((s) => s.documentId === 'doc-10')!;
    expect(stepDoc10.expected.lines).toHaveLength(0);
    expect(
      gradeDocumentStep(doc10, {
        kind: 'document',
        decision: 'reject',
        reasons: ['INVALID_TAX_NO']
      }).score
    ).toBe(100);
  });

  it('preserves exact financial statement figures without interference from setup or document errors', () => {
    const project = rawProject as ProjectPackage;
    const journalEntries = project.steps
      .filter((s) => s.stage !== 'setup' && s.stage !== 'document')
      .map((s) => s.expected.lines);

    const tb = computeTrialBalance(project.accounts, journalEntries);
    expect(tb.balanced).toBe(true);
    expect(tb.totalDebit).toBe(tb.totalCredit);

    const fs = computeFinancialStatements(project.accounts, journalEntries);
    expect(fs.operatingIncome).toBe(9950000);
    expect(fs.netIncome).toBe(9950000);
    expect(fs.balanceSheetBalanced).toBe(true);
  });

  it('keeps legacy v1.0.0 attempt records valid and computes proportional weighted scores', () => {
    const project = rawProject as ProjectPackage;
    const legacySteps = project.steps.filter(
      (s) => s.stage !== 'setup' && s.stage !== 'document'
    );
    const legacyAnswers: StepAnswer[] = legacySteps.map((s) => ({
      stepId: s.id,
      tryNo: 1,
      response: { kind: 'journal', lines: s.expected.lines },
      score: 100
    }));

    const legacyAttempt = {
      schemaVersion: 1,
      attemptId: 'att-legacy-1',
      projectId: 'service-01',
      projectVersion: '1.0.0',
      rubricVersion: '1.0.0',
      mode: 'exam' as const,
      status: 'completed' as const,
      startedAt: '2026-01-01T09:00:00Z',
      updatedAt: '2026-01-01T09:30:00Z',
      answers: legacyAnswers,
      finalScore: 100
    };

    expect(validateAttemptRecord(legacyAttempt).ok).toBe(true);
    expect(computeWeightedAttemptScore(legacySteps, legacyAnswers)).toBe(100);
  });
});
