import type { GradeFeedback } from './engine.js';

export type AssessmentErrorCode = Exclude<GradeFeedback['code'], 'CORRECT'>;

export const ASSESSMENT_ERROR_CODES = [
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
] as const satisfies readonly AssessmentErrorCode[];

export interface PracticeErrorSession {
  attemptId: string;
  completedAt: string;
  mode: 'practice' | 'exam';
  completed: boolean;
  errorCodes: AssessmentErrorCode[];
}

export interface AdaptiveSuggestion {
  category: AssessmentErrorCode;
  recentOccurrences: number;
  reason: string;
}

export function suggestAdaptivePractice(
  sessions: PracticeErrorSession[]
): AdaptiveSuggestion[] {
  const recent = sessions
    .filter((session) => session.mode === 'practice')
    .filter((session) => session.completed)
    .sort((a, b) => b.completedAt.localeCompare(a.completedAt))
    .slice(0, 5);
  const counts = new Map<AssessmentErrorCode, number>();
  for (const session of recent) {
    for (const code of new Set(session.errorCodes)) {
      counts.set(code, (counts.get(code) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .filter(([, count]) => count >= 2)
    .map(([category, recentOccurrences]) => ({
      category,
      recentOccurrences,
      reason: `This error appeared in ${recentOccurrences} of the last ${recent.length} practice attempts.`
    }));
}

export interface WeaknessDiagnosis {
  category: AssessmentErrorCode;
  masteryPercent: number;
}

export interface MasteryProgress {
  masteryPercent: number;
  consecutivePassingExercises: number;
  closed: boolean;
}

export interface AdaptiveLearningData {
  sessions: PracticeErrorSession[];
  mastery: Partial<Record<AssessmentErrorCode, MasteryProgress>>;
  focusedCategory: AssessmentErrorCode | null;
}

export function emptyAdaptiveLearningData(): AdaptiveLearningData {
  return { sessions: [], mastery: {}, focusedCategory: null };
}

export function parseAdaptiveLearningData(raw: string | null): AdaptiveLearningData {
  if (raw === null) return emptyAdaptiveLearningData();
  const parsed: unknown = JSON.parse(raw);
  if (
    typeof parsed !== 'object' ||
    parsed === null ||
    !('sessions' in parsed) ||
    !Array.isArray(parsed.sessions) ||
    !('mastery' in parsed) ||
    typeof parsed.mastery !== 'object' ||
    parsed.mastery === null ||
    !('focusedCategory' in parsed) ||
    !(parsed.focusedCategory === null || isAssessmentErrorCode(parsed.focusedCategory))
  ) {
    throw new Error('Saved adaptive learning data has an invalid shape.');
  }
  const sessions: PracticeErrorSession[] = [];
  for (const session of parsed.sessions) {
    if (
      typeof session !== 'object' ||
      session === null ||
      !('attemptId' in session) ||
      typeof session.attemptId !== 'string' ||
      !('completedAt' in session) ||
      typeof session.completedAt !== 'string' ||
      !('mode' in session) ||
      (session.mode !== 'practice' && session.mode !== 'exam') ||
      !('completed' in session) ||
      typeof session.completed !== 'boolean' ||
      !('errorCodes' in session) ||
      !Array.isArray(session.errorCodes) ||
      !session.errorCodes.every(isAssessmentErrorCode)
    ) {
      throw new Error('Saved adaptive practice session is invalid.');
    }
    sessions.push({
      attemptId: session.attemptId,
      completedAt: session.completedAt,
      mode: session.mode,
      completed: session.completed,
      errorCodes: session.errorCodes
    });
  }
  const mastery: AdaptiveLearningData['mastery'] = {};
  for (const [category, value] of Object.entries(parsed.mastery)) {
    if (
      !isAssessmentErrorCode(category) ||
      typeof value !== 'object' ||
      value === null ||
      !('masteryPercent' in value) ||
      typeof value.masteryPercent !== 'number' ||
      !Number.isFinite(value.masteryPercent) ||
      value.masteryPercent < 0 ||
      value.masteryPercent > 100 ||
      !('consecutivePassingExercises' in value) ||
      !Number.isSafeInteger(value.consecutivePassingExercises) ||
      value.consecutivePassingExercises < 0 ||
      !('closed' in value) ||
      typeof value.closed !== 'boolean'
    ) {
      throw new Error('Saved adaptive mastery record is invalid.');
    }
    mastery[category] = {
      masteryPercent: value.masteryPercent,
      consecutivePassingExercises: value.consecutivePassingExercises,
      closed: value.closed
    };
  }
  if (parsed.focusedCategory !== null && mastery[parsed.focusedCategory]?.closed) {
    throw new Error('Closed adaptive mastery cannot remain active.');
  }
  return {
    sessions: sessions.slice(-50),
    mastery,
    focusedCategory: parsed.focusedCategory
  };
}

export function recordPracticeAnswer(
  current: AdaptiveLearningData,
  attemptId: string,
  completedAt: string,
  errorCodes: AssessmentErrorCode[],
  scorePercent: number,
  completed = false
): AdaptiveLearningData {
  if (
    !attemptId ||
    !completedAt ||
    !Number.isFinite(scorePercent) ||
    scorePercent < 0 ||
    scorePercent > 100 ||
    errorCodes.some((code) => !ASSESSMENT_ERROR_CODES.includes(code))
  ) {
    throw new RangeError('Adaptive practice result is invalid.');
  }
  const existing = current.sessions.find((session) => session.attemptId === attemptId);
  const updatedSession: PracticeErrorSession = existing
    ? {
        ...existing,
        completedAt,
        completed: existing.completed || completed,
        errorCodes: [...new Set([...existing.errorCodes, ...errorCodes])]
      }
    : {
        attemptId,
        completedAt,
        mode: 'practice',
        completed,
        errorCodes: [...new Set(errorCodes)]
      };
  const sessions = existing
    ? current.sessions.map((session) =>
        session.attemptId === attemptId ? updatedSession : session
      )
    : [...current.sessions, updatedSession];
  if (current.focusedCategory === null) {
    return { ...current, sessions };
  }
  const focusedCategory = current.focusedCategory;
  const relevantScore = errorCodes.includes(focusedCategory)
    ? Math.min(scorePercent, 79)
    : scorePercent;
  const mastery = updateMasteryProgress(
    current.mastery[focusedCategory] ?? {
      masteryPercent: 0,
      consecutivePassingExercises: 0,
      closed: false
    },
    relevantScore
  );
  return {
    sessions,
    mastery: { ...current.mastery, [focusedCategory]: mastery },
    focusedCategory: mastery.closed ? null : focusedCategory
  };
}

export function isAssessmentErrorCode(
  value: unknown
): value is AssessmentErrorCode {
  return (
    typeof value === 'string' &&
    ASSESSMENT_ERROR_CODES.includes(value as AssessmentErrorCode)
  );
}

export function diagnoseWeaknesses(
  masteryByCategory: Partial<Record<AssessmentErrorCode, number>>
): WeaknessDiagnosis[] {
  const diagnoses: WeaknessDiagnosis[] = [];
  for (const [category, mastery] of Object.entries(masteryByCategory)) {
    if (
      !ASSESSMENT_ERROR_CODES.includes(category as AssessmentErrorCode) ||
      mastery === undefined ||
      !Number.isFinite(mastery) ||
      mastery < 0 ||
      mastery > 100
    ) {
      throw new RangeError('Mastery data contains an invalid category or score.');
    }
    if (mastery < 75) {
      diagnoses.push({
        category: category as AssessmentErrorCode,
        masteryPercent: mastery
      });
    }
  }
  return diagnoses;
}

export function updateMasteryProgress(
  current: MasteryProgress,
  exerciseScorePercent: number
): MasteryProgress {
  if (
    !Number.isFinite(current.masteryPercent) ||
    current.masteryPercent < 0 ||
    current.masteryPercent > 100 ||
    !Number.isInteger(current.consecutivePassingExercises) ||
    current.consecutivePassingExercises < 0 ||
    !Number.isFinite(exerciseScorePercent) ||
    exerciseScorePercent < 0 ||
    exerciseScorePercent > 100
  ) {
    throw new RangeError('Mastery and exercise scores must be within 0..100.');
  }
  const consecutivePassingExercises =
    exerciseScorePercent >= 80
      ? current.consecutivePassingExercises + 1
      : 0;
  return {
    masteryPercent: exerciseScorePercent,
    consecutivePassingExercises,
    closed: consecutivePassingExercises >= 3
  };
}
