import type { JournalLine, LocalizedText } from './types.js';
import { validateSectorCasesFn } from './generatedSectorCasesValidator.js';

export interface SectorPracticeCase {
  id: string;
  title: LocalizedText;
  concept: LocalizedText;
  journalEntries?: JournalLine[][];
  [key: string]: unknown;
}

export interface SectorCasePackage {
  schemaVersion: 1;
  id: string;
  sector: 'construction' | 'restaurant' | 'hotel' | 'healthcare' | 'customs' | 'concrete';
  currency: { code: string; minorUnit: number };
  cases: SectorPracticeCase[];
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isLocalizedText(value: unknown): value is LocalizedText {
  return (
    isObject(value) &&
    typeof value.ar === 'string' &&
    value.ar.trim().length > 0 &&
    typeof value.en === 'string' &&
    value.en.trim().length > 0
  );
}

function isJournalLine(value: unknown): value is JournalLine {
  return (
    isObject(value) &&
    typeof value.account === 'string' &&
    (value.side === 'debit' || value.side === 'credit') &&
    typeof value.amount === 'number' &&
    Number.isSafeInteger(value.amount) &&
    value.amount > 0
  );
}

function isBalanced(entry: JournalLine[]): boolean {
  const debit = entry
    .filter((line) => line.side === 'debit')
    .reduce((sum, line) => sum + line.amount, 0);
  const credit = entry
    .filter((line) => line.side === 'credit')
    .reduce((sum, line) => sum + line.amount, 0);
  return (
    Number.isSafeInteger(debit) &&
    Number.isSafeInteger(credit) &&
    debit > 0 &&
    debit === credit
  );
}

function isJournalEntries(value: unknown): value is JournalLine[][] {
  if (!Array.isArray(value) || value.length === 0) return false;
  return value.every(
    (entry) =>
      Array.isArray(entry) &&
      entry.length >= 2 &&
      entry.every(isJournalLine) &&
      isBalanced(entry)
  );
}

function isSectorPracticeCase(value: unknown): value is SectorPracticeCase {
  return (
    isObject(value) &&
    typeof value.id === 'string' &&
    value.id.length > 0 &&
    isLocalizedText(value.title) &&
    isLocalizedText(value.concept) &&
    (value.journalEntries === undefined ||
      (Array.isArray(value.journalEntries) &&
        (value.journalEntries.length === 0 || isJournalEntries(value.journalEntries))))
  );
}

export function isSectorCasePackage(value: unknown): value is SectorCasePackage {
  if (!validateSectorCasesFn(value)) return false;
  return (
    isObject(value) &&
    value.schemaVersion === 1 &&
    typeof value.id === 'string' &&
    value.id.length > 0 &&
    (value.sector === 'construction' ||
      value.sector === 'restaurant' ||
      value.sector === 'hotel' ||
      value.sector === 'healthcare' ||
      value.sector === 'customs' ||
      value.sector === 'concrete') &&
    isObject(value.currency) &&
    typeof value.currency.code === 'string' &&
    /^[A-Z]{3}$/.test(value.currency.code) &&
    typeof value.currency.minorUnit === 'number' &&
    Number.isInteger(value.currency.minorUnit) &&
    value.currency.minorUnit >= 0 &&
    value.currency.minorUnit <= 6 &&
    Array.isArray(value.cases) &&
    value.cases.length >= 3 &&
    value.cases.every(isSectorPracticeCase) &&
    new Set(
      value.cases.map((scenario) => (isObject(scenario) ? scenario.id : undefined))
    ).size === value.cases.length
  );
}
