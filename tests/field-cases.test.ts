import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  parseAccountingCaseLibrary,
  parseFieldCaseLibrary
} from '../src/domain/caseLibrary.js';
import { ERP_CLOSE_STEPS, scoreErpCloseDecision } from '../src/domain/erpSim.js';
import {
  emptyStreakProgress,
  parseStreakProgress,
  recordStreakActivity
} from '../src/domain/streak.js';

function readJson(path: string): unknown {
  return JSON.parse(readFileSync(resolve(process.cwd(), path), 'utf8')) as unknown;
}

describe('practice case libraries', () => {
  it('provides at least 30 valid balanced cases with three cases per sector', () => {
    const data = parseAccountingCaseLibrary(readJson('public/library/drills.json'));
    expect(data.cases.length).toBeGreaterThanOrEqual(30);
    const sectorCounts = new Map<string, number>();
    for (const practiceCase of data.cases.filter((item) => item.group === 'sector')) {
      sectorCounts.set(
        practiceCase.category,
        (sectorCounts.get(practiceCase.category) ?? 0) + 1
      );
    }
    expect(Object.fromEntries(sectorCounts)).toEqual({
      construction: 3,
      restaurant: 3,
      hotel: 3,
      healthcare: 3
    });
    expect(new Set(data.cases.map((item) => item.id)).size).toBe(data.cases.length);
    expect(() =>
      parseAccountingCaseLibrary({
        ...data,
        cases: [
          {
            ...data.cases[0],
            journal: [
              { account: 'Cash', side: 'debit', amount: 100 },
              { account: 'Capital', side: 'credit', amount: 99 }
            ]
          },
          ...data.cases.slice(1)
        ]
      })
    ).toThrow('unbalanced');
  });

  it('includes exactly the three specified field dilemmas with bilingual actions and balanced entries', () => {
    const data = parseFieldCaseLibrary(readJson('public/library/field-cases.json'));
    expect(data.cases.map((item) => item.id)).toEqual([
      'grni-received-not-invoiced',
      'inventory-shortage',
      'supplier-distress'
    ]);
    for (const item of data.cases) {
      expect(item.title.ar).toBeTruthy();
      expect(item.title.en).toBeTruthy();
      expect(item.actions.length).toBeGreaterThan(0);
      for (const action of item.actions) {
        expect(action.ar).toBeTruthy();
        expect(action.en).toBeTruthy();
      }
    }
  });

  it('includes 100 unique bilingual interview questions and 30/60-day study plans', () => {
    const interview = readJson('public/library/interview.json') as {
      questions: { id: string; question: { ar: string; en: string } }[];
    };
    expect(interview.questions).toHaveLength(100);
    expect(new Set(interview.questions.map((item) => item.id)).size).toBe(100);
    for (const item of interview.questions) {
      expect(item.question.ar).toBeTruthy();
      expect(item.question.en).toBeTruthy();
    }
    const plans = readJson('public/library/study-plans.json') as {
      plans: { days: number; weeks: { week: number }[] }[];
    };
    expect(plans.plans.map((plan) => plan.days)).toEqual([30, 60]);
    expect(plans.plans.map((plan) => plan.weeks.length)).toEqual([4, 8]);
  });
});

describe('practice simulations', () => {
  it('scores all six close decisions and rejects an unknown choice', () => {
    expect(ERP_CLOSE_STEPS).toHaveLength(6);
    for (const step of ERP_CLOSE_STEPS) {
      expect(scoreErpCloseDecision(step, step.correctOptionId, 'en').correct).toBe(true);
      const wrong = step.options.find((option) => option.id !== step.correctOptionId);
      expect(wrong).toBeDefined();
      expect(scoreErpCloseDecision(step, wrong!.id, 'ar').correct).toBe(false);
    }
    expect(() =>
      scoreErpCloseDecision(ERP_CLOSE_STEPS[0]!, 'unknown-choice', 'en')
    ).toThrow('Unknown option');
  });

  it('counts unique consecutive local practice days without extending a missed-day streak', () => {
    let progress = recordStreakActivity(emptyStreakProgress(), '2027-03-01');
    progress = recordStreakActivity(progress, '2027-03-01');
    expect(progress.currentDays).toBe(1);
    progress = recordStreakActivity(progress, '2027-03-02');
    expect(progress.currentDays).toBe(2);
    progress = recordStreakActivity(progress, '2027-03-04');
    expect(progress.currentDays).toBe(1);
    expect(progress.longestDays).toBe(2);
    expect(parseStreakProgress(progress)).toEqual(progress);
    expect(() =>
      recordStreakActivity(progress, '2027-02-30')
    ).toThrow('valid calendar date');
  });
});
