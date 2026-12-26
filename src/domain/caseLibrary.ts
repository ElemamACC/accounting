import { isBalanced } from './engine.js';
import type { JournalLine, LocalizedText } from './types.js';

export interface AccountingPracticeCase {
  id: string;
  group: 'stage' | 'sector';
  category: string;
  title: LocalizedText;
  scenario: LocalizedText;
  concept: LocalizedText;
  solution: LocalizedText;
  journal: JournalLine[];
}

export interface AccountingCaseLibrary {
  schemaVersion: 1;
  currency: { code: string; minorUnit: number };
  cases: AccountingPracticeCase[];
}

export interface FieldCase {
  id: string;
  title: LocalizedText;
  situation: LocalizedText;
  actions: LocalizedText[];
  journal: JournalLine[];
}

export interface FieldCaseLibrary {
  schemaVersion: 1;
  cases: FieldCase[];
}

function isLocalizedText(value: unknown): value is LocalizedText {
  return (
    typeof value === 'object' &&
    value !== null &&
    'ar' in value &&
    typeof value.ar === 'string' &&
    value.ar.length > 0 &&
    'en' in value &&
    typeof value.en === 'string' &&
    value.en.length > 0
  );
}

function isJournalLine(value: unknown): value is JournalLine {
  return (
    typeof value === 'object' &&
    value !== null &&
    'account' in value &&
    typeof value.account === 'string' &&
    value.account.length > 0 &&
    'side' in value &&
    (value.side === 'debit' || value.side === 'credit') &&
    'amount' in value &&
    typeof value.amount === 'number' &&
    Number.isSafeInteger(value.amount) &&
    value.amount > 0
  );
}

function isJournal(value: unknown): value is JournalLine[] {
  if (!Array.isArray(value) || value.length < 2) return false;
  const lines = value.filter(isJournalLine);
  return lines.length === value.length && isBalanced(lines);
}

export function parseAccountingCaseLibrary(value: unknown): AccountingCaseLibrary {
  if (
    typeof value !== 'object' ||
    value === null ||
    !('schemaVersion' in value) ||
    value.schemaVersion !== 1 ||
    !('currency' in value) ||
    typeof value.currency !== 'object' ||
    value.currency === null ||
    !('code' in value.currency) ||
    value.currency.code !== 'LYD' ||
    !('minorUnit' in value.currency) ||
    value.currency.minorUnit !== 3 ||
    !('cases' in value) ||
    !Array.isArray(value.cases)
  ) {
    throw new Error('Accounting case library has an invalid schema or currency.');
  }
  const ids = new Set<string>();
  for (const item of value.cases) {
    if (
      typeof item !== 'object' ||
      item === null ||
      !('id' in item) ||
      typeof item.id !== 'string' ||
      ids.has(item.id) ||
      !('group' in item) ||
      (item.group !== 'stage' && item.group !== 'sector') ||
      !('category' in item) ||
      typeof item.category !== 'string' ||
      !('title' in item) ||
      !isLocalizedText(item.title) ||
      !('scenario' in item) ||
      !isLocalizedText(item.scenario) ||
      !('concept' in item) ||
      !isLocalizedText(item.concept) ||
      !('solution' in item) ||
      !isLocalizedText(item.solution) ||
      !('journal' in item) ||
      !isJournal(item.journal)
    ) {
      throw new Error('Accounting case is invalid, unbalanced or duplicated.');
    }
    ids.add(item.id);
  }
  if (value.cases.length < 30) {
    throw new Error('Accounting case library must contain at least 30 cases.');
  }
  return value as AccountingCaseLibrary;
}

export function parseFieldCaseLibrary(value: unknown): FieldCaseLibrary {
  if (
    typeof value !== 'object' ||
    value === null ||
    !('schemaVersion' in value) ||
    value.schemaVersion !== 1 ||
    !('cases' in value) ||
    !Array.isArray(value.cases)
  ) {
    throw new Error('Field-case library has an invalid schema.');
  }
  const ids = new Set<string>();
  for (const item of value.cases) {
    if (
      typeof item !== 'object' ||
      item === null ||
      !('id' in item) ||
      typeof item.id !== 'string' ||
      ids.has(item.id) ||
      !('title' in item) ||
      !isLocalizedText(item.title) ||
      !('situation' in item) ||
      !isLocalizedText(item.situation) ||
      !('actions' in item) ||
      !Array.isArray(item.actions) ||
      item.actions.length === 0 ||
      !item.actions.every(isLocalizedText) ||
      !('journal' in item) ||
      !isJournal(item.journal)
    ) {
      throw new Error('Field case is invalid, unbalanced or duplicated.');
    }
    ids.add(item.id);
  }
  if (value.cases.length !== 3) {
    throw new Error('Exactly three field cases are required.');
  }
  return value as FieldCaseLibrary;
}
