import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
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
  it('validates v2+ project package with setup and document stages', () => {
    const res = validateProjectPackage(rawProject);
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    const majorVer = Number(res.data.version.split('.')[0]);
    expect(majorVer).toBeGreaterThanOrEqual(2);
    const setupSteps = res.data.steps.filter((s) => s.stage === 'setup');
    const docSteps = res.data.steps.filter((s) => s.stage === 'document');
    expect(setupSteps).toHaveLength(1);
    expect(docSteps.length).toBeGreaterThanOrEqual(3);
  });

  it('grades chart of accounts classification into the 5 groups and normal sides', () => {
    const project = rawProject as ProjectPackage;

    const fullScore = gradeSetupStep(project.accounts, {
      kind: 'setup',
      classifications: project.accounts.map((a) => ({
        code: a.code,
        class: a.class,
        normalSide: a.normalSide
      }))
    });
    expect(fullScore.score).toBe(100);
    expect(fullScore.passed).toBe(true);

    const partial = gradeSetupStep(project.accounts, {
      kind: 'setup',
      classifications: project.accounts.map((a, idx) => ({
        code: a.code,
        class: idx === 0 ? 'liability' : a.class,
        normalSide: a.normalSide
      }))
    });
    expect(partial.score).toBeGreaterThan(80);
    expect(partial.score).toBeLessThan(100);
    expect(partial.passed).toBe(false);
  });

  it('grades defective documents doc-09 (MISSING_STAMP) and doc-10 (INVALID_TAX_NO) without requiring journal entries', () => {
    const project = rawProject as ProjectPackage;
    const doc09 = project.documents.find((d) => d.id === 'doc-09')!;
    const doc10 = project.documents.find((d) => d.id === 'doc-10')!;
    const stepDoc09 = project.steps.find((s) => s.id === 'step-doc-09')!;
    const stepDoc10 = project.steps.find((s) => s.id === 'step-doc-10')!;

    expect(stepDoc09.expected.lines).toHaveLength(0);
    expect(stepDoc10.expected.lines).toHaveLength(0);

    const res09 = gradeDocumentStep(doc09, {
      kind: 'document',
      decision: 'reject',
      reasons: ['MISSING_STAMP']
    });
    expect(res09.score).toBe(100);
    expect(res09.passed).toBe(true);

    const res10 = gradeDocumentStep(doc10, {
      kind: 'document',
      decision: 'reject',
      reasons: ['INVALID_TAX_NO']
    });
    expect(res10.score).toBe(100);
    expect(res10.passed).toBe(true);

    const halfCredit = gradeDocumentStep(doc09, {
      kind: 'document',
      decision: 'reject',
      reasons: ['WRONG_RECIPIENT']
    });
    expect(halfCredit.score).toBe(50);
    expect(halfCredit.passed).toBe(false);
  });

  it('keeps legacy v1.0.0 attempts valid and computes proportional stage weights', () => {
    const project = rawProject as ProjectPackage;
    const legacySteps = project.steps.filter(
      (s) => s.stage === 'journal' || s.stage === 'adjustment'
    );

    const legacyAnswers: StepAnswer[] = legacySteps.map((s) => ({
      stepId: s.id,
      tryNo: 1,
      response: { kind: 'journal', lines: s.expected.lines },
      score: 100
    }));

    const attemptCheck = validateAttemptRecord({
      schemaVersion: 1,
      attemptId: 'att-legacy-v1',
      projectId: 'service-01',
      projectVersion: '1.0.0',
      rubricVersion: '1.0.0',
      mode: 'exam',
      status: 'completed',
      startedAt: '2026-01-01T09:00:00Z',
      updatedAt: '2026-01-01T09:20:00Z',
      answers: legacyAnswers,
      finalScore: 100
    });
    expect(attemptCheck.ok).toBe(true);
    expect(computeWeightedAttemptScore(legacySteps, legacyAnswers)).toBe(100);
  });
});
