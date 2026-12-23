import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import type { ProjectPackage, StepAnswer } from '../src/domain/types.js';
import { buildFinancialStatements } from '../src/domain/statements.js';

const projectPath = path.resolve(process.cwd(), 'public/content/project-service-01.json');
const project = JSON.parse(fs.readFileSync(projectPath, 'utf8')) as ProjectPackage;

describe('Financial Statements Generator (IFRS 18 & Balance Sheet)', () => {
  it('generates balanced statements from expected project entries', () => {
    const answers: StepAnswer[] = project.steps
      .filter((s) => s.stage !== 'document')
      .map((s) => ({
        stepId: s.id,
        tryNo: 1,
        response: { kind: 'journal', lines: s.expected.lines },
        score: 100
      }));

    const fsOut = buildFinancialStatements(project, answers);
    expect(fsOut.totalTrialDebit).toBe(fsOut.totalTrialCredit);
    expect(fsOut.balanceSheet.isBalanced).toBe(true);
    expect(fsOut.balanceSheet.totalAssets).toBe(fsOut.balanceSheet.totalLiabilitiesAndEquity);
  });
});
