import { describe, expect, it } from 'vitest';
import {
  ASSESSMENT_ERROR_CODES,
  diagnoseWeaknesses,
  emptyAdaptiveLearningData,
  recordPracticeAnswer,
  suggestAdaptivePractice,
  updateMasteryProgress
} from '../src/domain/adaptive.js';
import { GradeFeedback } from '../src/domain/engine.js';

describe('adaptive learning and mastery loop', () => {
  it('uses the grading engine error categories and recommends repeated practice errors', () => {
    const engineCodes: GradeFeedback['code'][] = [
      'CORRECT',
      'UNBALANCED_ENTRY',
      'EMPTY_ENTRY',
      'WRONG_ACCOUNT',
      'WRONG_SIDE',
      'WRONG_AMOUNT',
      'DOC_WRONG_DECISION',
      'DOC_WRONG_REASONS',
      'SETUP_WRONG_GROUP',
      'SETUP_WRONG_SIDE',
      'STMT_WRONG_BUCKET',
      'CLOSING_UNBALANCED',
      'CLOSING_INCOMPLETE'
    ];
    expect(ASSESSMENT_ERROR_CODES).toHaveLength(engineCodes.length - 1);
    expect(new Set(ASSESSMENT_ERROR_CODES).size).toBe(ASSESSMENT_ERROR_CODES.length);
    expect(
      suggestAdaptivePractice([
        { attemptId: 'p2', mode: 'practice', completed: true, completedAt: '2026-03-05', errorCodes: ['WRONG_SIDE'] },
        { attemptId: 'e1', mode: 'exam', completed: true, completedAt: '2026-03-04', errorCodes: ['WRONG_SIDE'] },
        { attemptId: 'p1', mode: 'practice', completed: true, completedAt: '2026-03-03', errorCodes: ['WRONG_SIDE'] }
      ])
    ).toHaveLength(1);
  });

  it('diagnoses mastery below 75 and closes a weakness only after three 80+ scores', () => {
    expect(diagnoseWeaknesses({ WRONG_AMOUNT: 74, WRONG_SIDE: 75 })).toEqual([
      { category: 'WRONG_AMOUNT', masteryPercent: 74 }
    ]);
    let progress = {
      masteryPercent: 70,
      consecutivePassingExercises: 0,
      closed: false
    };
    progress = updateMasteryProgress(progress, 82);
    expect(progress.closed).toBe(false);
    progress = updateMasteryProgress(progress, 80);
    expect(progress.closed).toBe(false);
    progress = updateMasteryProgress(progress, 80);
    expect(progress.closed).toBe(true);
    expect(updateMasteryProgress(progress, 79).closed).toBe(false);
  });

  it('groups graded errors by practice attempt and closes focused practice after three passes', () => {
    let data = emptyAdaptiveLearningData();
    data.focusedCategory = 'WRONG_AMOUNT';
    data = recordPracticeAnswer(
      data,
      'practice-attempt',
      '2026-03-01T00:00:00Z',
      ['WRONG_AMOUNT'],
      80
    );
    data = recordPracticeAnswer(
      data,
      'practice-attempt',
      '2026-03-01T00:01:00Z',
      [],
      85
    );
    data = recordPracticeAnswer(
      data,
      'practice-attempt',
      '2026-03-01T00:01:30Z',
      [],
      80
    );
    expect(data.sessions).toHaveLength(1);
    expect(data.sessions[0]?.errorCodes).toEqual(['WRONG_AMOUNT']);
    expect(data.mastery.WRONG_AMOUNT?.closed).toBe(false);
    data = recordPracticeAnswer(
      data,
      'practice-attempt',
      '2026-03-01T00:02:00Z',
      [],
      82,
      true
    );
    expect(data.mastery.WRONG_AMOUNT?.closed).toBe(true);
    expect(data.focusedCategory).toBeNull();
  });
});
