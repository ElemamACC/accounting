export interface StreakProgress {
  lastActiveDate: string | null;
  currentDays: number;
  longestDays: number;
}

export function emptyStreakProgress(): StreakProgress {
  return { lastActiveDate: null, currentDays: 0, longestDays: 0 };
}

function parseUtcDate(date: string): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new Error('Streak dates must use YYYY-MM-DD.');
  }
  const timestamp = Date.parse(`${date}T00:00:00.000Z`);
  if (!Number.isFinite(timestamp) || new Date(timestamp).toISOString().slice(0, 10) !== date) {
    throw new Error('Streak date is not a valid calendar date.');
  }
  return timestamp;
}

export function recordStreakActivity(
  progress: StreakProgress,
  date: string
): StreakProgress {
  const currentTimestamp = parseUtcDate(date);
  if (progress.lastActiveDate === date) return { ...progress };
  const yesterday = progress.lastActiveDate
    ? parseUtcDate(progress.lastActiveDate)
    : Number.NaN;
  const consecutive = currentTimestamp - yesterday === 86_400_000;
  const currentDays = consecutive ? progress.currentDays + 1 : 1;
  return {
    lastActiveDate: date,
    currentDays,
    longestDays: Math.max(progress.longestDays, currentDays)
  };
}

export function parseStreakProgress(value: unknown): StreakProgress {
  if (
    typeof value !== 'object' ||
    value === null ||
    !('lastActiveDate' in value) ||
    !(value.lastActiveDate === null || typeof value.lastActiveDate === 'string') ||
    !('currentDays' in value) ||
    typeof value.currentDays !== 'number' ||
    !Number.isSafeInteger(value.currentDays) ||
    value.currentDays < 0 ||
    !('longestDays' in value) ||
    typeof value.longestDays !== 'number' ||
    !Number.isSafeInteger(value.longestDays) ||
    value.longestDays < value.currentDays
  ) {
    throw new Error('Saved streak progress is invalid.');
  }
  if (value.lastActiveDate !== null) parseUtcDate(value.lastActiveDate);
  return {
    lastActiveDate: value.lastActiveDate,
    currentDays: value.currentDays,
    longestDays: value.longestDays
  };
}
