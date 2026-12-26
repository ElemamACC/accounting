import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  computeWeightedAttemptScore,
  generateExpectedClosingLines,
  gradeSetupStep,
  gradeStatementsStep
} from '../src/domain/engine.js';
import { validateAttemptRecord } from '../src/domain/schemas.js';
import type { ProjectPackage } from '../src/domain/types.js';

const project = JSON.parse(
  readFileSync(resolve(process.cwd(), 'public/content/project-service-01.json'), 'utf-8')
) as ProjectPackage;

describe('Assessment integrity', () => {
  it('does not award setup credit for untouched classifications', () => {
    const result = gradeSetupStep(project.accounts, {
      kind: 'setup',
      classifications: []
    });

    expect(result.score).toBe(0);
    expect(result.passed).toBe(false);
  });

  it('counts unanswered stages as zero instead of renormalizing them away', () => {
    const completeAnswers = project.steps.map((step) => ({
      stepId: step.id,
      score: 100
    }));
    const setupStepIds = new Set(
      project.steps.filter((step) => step.stage === 'setup').map((step) => step.id)
    );
    const withoutSetup = completeAnswers.filter(
      (answer) => !setupStepIds.has(answer.stepId)
    );

    expect(computeWeightedAttemptScore(project.steps, completeAnswers)).toBe(100);
    expect(computeWeightedAttemptScore(project.steps, withoutSetup)).toBeLessThan(100);
  });

  it('does not infer statement classifications when choices are omitted', () => {
    const entries = project.steps
      .filter(
        (step) =>
          step.stage !== 'setup' &&
          step.stage !== 'document' &&
          step.stage !== 'statements'
      )
      .map((step) => step.expected.lines);
    const closingLines = generateExpectedClosingLines(project.accounts, entries);

    const result = gradeStatementsStep(project.accounts, entries, {
      kind: 'statements',
      classifications: [],
      closingLines
    });

    expect(result.score).toBe(50);
    expect(result.passed).toBe(false);
  });

  it('keeps incomplete legacy-shaped responses importable without inventing answer values', () => {
    const result = validateAttemptRecord({
      schemaVersion: 1,
      attemptId: 'integrity-missing-defaults',
      projectId: project.id,
      projectVersion: project.version,
      rubricVersion: '2.2.0',
      mode: 'practice',
      status: 'in_progress',
      startedAt: '2026-12-26T00:00:00Z',
      updatedAt: '2026-12-26T00:00:00Z',
      answers: [
        {
          stepId: 'step-setup',
          tryNo: 1,
          response: {
            kind: 'setup',
            classifications: [{ code: project.accounts[0]!.code }]
          },
          score: 0
        },
        {
          stepId: 'step-statements',
          tryNo: 1,
          response: {
            kind: 'statements',
            classifications: [{ code: project.accounts[0]!.code }],
            closingLines: []
          },
          score: 0
        }
      ],
      finalScore: null
    });

    expect(result.ok).toBe(true);
  });
});
