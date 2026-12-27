import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  deleteAttempt,
  deleteAttemptDraft,
  exportBackup,
  getAttempt,
  getAttemptDraft,
  getSettings,
  importBackup,
  listAttempts,
  resetDbConnection,
  saveAttempt,
  saveAttemptDraft,
  saveSettings
} from '../src/storage/db.js';
import { formatMoney, pickText, t } from '../src/i18n/strings.js';
import type { AttemptDraftRecord, AttemptRecord } from '../src/domain/types.js';

function makeAttempt(id: string, updatedAt: string, score: number): AttemptRecord {
  return {
    schemaVersion: 1,
    attemptId: id,
    projectId: 'service-01',
    projectVersion: '1.0.0',
    rubricVersion: '1.0.0',
    mode: 'practice',
    status: 'completed',
    startedAt: '2026-01-01T08:00:00Z',
    updatedAt,
    answers: [],
    finalScore: score
  };
}

describe('Batch 1B: IndexedDB Storage, Backup & i18n', () => {
  beforeEach(async () => {
    await resetDbConnection();
    indexedDB.deleteDatabase('accounting-trainer-db');
  });

  it('persists and retrieves user settings', async () => {
    const initial = await getSettings();
    expect(initial.lang).toBe('ar');

    await saveSettings({ lang: 'en', displayCurrency: 'USD', decimalPlaces: 2 });
    const updated = await getSettings();
    expect(updated.lang).toBe('en');
    expect(updated.displayCurrency).toBe('USD');
  });

  it('saves, lists, and deletes attempts properly', async () => {
    const a1 = makeAttempt('att-1', '2026-01-01T10:00:00Z', 80);
    const a2 = makeAttempt('att-2', '2026-01-01T12:00:00Z', 95);

    await saveAttempt(a1);
    await saveAttempt(a2);

    const fetched = await getAttempt('att-1');
    expect(fetched?.finalScore).toBe(80);

    const all = await listAttempts('service-01');
    expect(all).toHaveLength(2);
    expect(all[0]!.attemptId).toBe('att-2'); // newest first

    await deleteAttempt('att-1');
    expect(await listAttempts()).toHaveLength(1);
  });

  it('persists editable drafts across database connections and clears them with their attempt', async () => {
    const draft: AttemptDraftRecord = {
      attemptId: 'att-draft',
      projectId: 'service-01',
      projectVersion: '2.1.0',
      stepId: 'step-02',
      journalLines: [{ account: '1020', side: 'debit', amountMajor: '125.000' }],
      closingLines: [],
      setup: { '1020': { class: 'asset', normalSide: 'debit' } },
      statementBuckets: { '1020': 'current_asset' },
      documentDecision: null,
      documentReasons: [],
      updatedAt: '2026-12-26T12:00:00Z'
    };
    await saveAttemptDraft(draft);

    await resetDbConnection();
    expect(await getAttemptDraft(draft.attemptId)).toEqual(draft);

    await saveAttempt(makeAttempt(draft.attemptId, draft.updatedAt, 0));
    await deleteAttempt(draft.attemptId);
    expect(await getAttemptDraft(draft.attemptId)).toBeUndefined();
  });

  it('exports and imports backup packages in merge and replace modes', async () => {
    await saveAttempt(makeAttempt('att-1', '2026-01-01T10:00:00Z', 70));
    await saveSettings({ lang: 'en', displayCurrency: 'LYD', decimalPlaces: 3 });

    const exported = await exportBackup();
    expect(exported.attempts).toHaveLength(1);

    // Update local attempt to a newer timestamp
    await saveAttempt(makeAttempt('att-1', '2026-01-01T15:00:00Z', 98));

    // Merge import should NOT overwrite newer local attempt
    const mergeRes = await importBackup(exported, 'merge');
    expect(mergeRes.importedAttempts).toBe(0);
    expect((await getAttempt('att-1'))?.finalScore).toBe(98);

    // Replace import MUST overwrite with backup state
    const replaceRes = await importBackup(exported, 'replace');
    expect(replaceRes.importedAttempts).toBe(1);
    expect((await getAttempt('att-1'))?.finalScore).toBe(70);
  });

  it('translates UI strings and formats money cleanly', () => {
    expect(t('debit', 'ar')).toBe('مدين');
    expect(t('debit', 'en')).toBe('Debit');
    expect(pickText({ ar: 'نص عربي', en: 'English text' }, 'en')).toBe('English text');

    const moneyEn = formatMoney(50000000, 3, 'LYD', 'en');
    expect(moneyEn).toBe('50,000.000 LYD');
  });
});
