import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type {
  AttemptDraftRecord,
  AttemptRecord,
  BackupPackage,
  UserSettings
} from '../domain/types.js';

export const DEFAULT_SETTINGS: UserSettings = {
  lang: 'ar',
  displayCurrency: 'LYD',
  decimalPlaces: 3
};

interface TrainerDB extends DBSchema {
  attempts: {
    key: string;
    value: AttemptRecord;
    indexes: {
      'by-project': string;
      'by-updated': string;
    };
  };
  settings: {
    key: string;
    value: UserSettings;
  };
  drafts: {
    key: string;
    value: AttemptDraftRecord;
  };
}

const DB_NAME = 'accounting-trainer-db';
const DB_VERSION = 2;
const SETTINGS_KEY = 'user-settings';

let dbPromise: Promise<IDBPDatabase<TrainerDB>> | null = null;

export function getDb(): Promise<IDBPDatabase<TrainerDB>> {
  if (!dbPromise) {
    dbPromise = openDB<TrainerDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('attempts')) {
          const store = db.createObjectStore('attempts', { keyPath: 'attemptId' });
          store.createIndex('by-project', 'projectId');
          store.createIndex('by-updated', 'updatedAt');
        }
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings');
        }
        if (!db.objectStoreNames.contains('drafts')) {
          db.createObjectStore('drafts', { keyPath: 'attemptId' });
        }
      }
    });
  }
  return dbPromise;
}

export async function resetDbConnection(): Promise<void> {
  if (dbPromise) {
    const db = await dbPromise;
    db.close();
    dbPromise = null;
  }
}

export async function getSettings(): Promise<UserSettings> {
  const db = await getDb();
  const saved = await db.get('settings', SETTINGS_KEY);
  return saved ? { ...DEFAULT_SETTINGS, ...saved } : { ...DEFAULT_SETTINGS };
}

export async function saveSettings(settings: UserSettings): Promise<void> {
  const db = await getDb();
  await db.put('settings', settings, SETTINGS_KEY);
}

export async function saveAttempt(attempt: AttemptRecord): Promise<void> {
  const { validateAttemptRecord } = await import('../domain/attemptValidation.js');
  const valid = validateAttemptRecord(attempt);
  if (!valid.ok) {
    throw new Error(`Invalid attempt record: ${valid.errors.join(', ')}`);
  }
  const db = await getDb();
  await db.put('attempts', attempt);
}

export async function getAttempt(attemptId: string): Promise<AttemptRecord | undefined> {
  const db = await getDb();
  return db.get('attempts', attemptId);
}

export async function listAttempts(projectId?: string): Promise<AttemptRecord[]> {
  const db = await getDb();
  const all = projectId
    ? await db.getAllFromIndex('attempts', 'by-project', projectId)
    : await db.getAll('attempts');
  return all.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function deleteAttempt(attemptId: string): Promise<void> {
  const db = await getDb();
  const tx = db.transaction(['attempts', 'drafts'], 'readwrite');
  await Promise.all([
    tx.objectStore('attempts').delete(attemptId),
    tx.objectStore('drafts').delete(attemptId),
    tx.done
  ]);
}

export async function saveAttemptDraft(draft: AttemptDraftRecord): Promise<void> {
  const db = await getDb();
  await db.put('drafts', draft);
}

export async function getAttemptDraft(
  attemptId: string
): Promise<AttemptDraftRecord | undefined> {
  const db = await getDb();
  return db.get('drafts', attemptId);
}

export async function deleteAttemptDraft(attemptId: string): Promise<void> {
  const db = await getDb();
  await db.delete('drafts', attemptId);
}

export async function exportBackup(): Promise<BackupPackage> {
  const [attempts, settings] = await Promise.all([listAttempts(), getSettings()]);
  return {
    app: 'accounting-trainer-pwa',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    attempts,
    settings
  };
}

export type ImportMode = 'merge' | 'replace';

export async function importBackup(
  rawJson: unknown,
  mode: ImportMode = 'merge'
): Promise<{ importedAttempts: number }> {
  const { validateBackupPackage } = await import('../domain/backupValidation.js');
  const valid = validateBackupPackage(rawJson);
  if (!valid.ok) {
    throw new Error(`Invalid backup package: ${valid.errors.join(', ')}`);
  }

  const pkg = valid.data;
  const db = await getDb();
  const tx = db.transaction(['attempts', 'settings', 'drafts'], 'readwrite');
  const attemptStore = tx.objectStore('attempts');
  const settingsStore = tx.objectStore('settings');
  const draftStore = tx.objectStore('drafts');

  if (mode === 'replace') {
    await attemptStore.clear();
    await draftStore.clear();
  }

  let importedAttempts = 0;
  for (const incoming of pkg.attempts) {
    if (mode === 'merge') {
      const existing = await attemptStore.get(incoming.attemptId);
      if (existing && existing.updatedAt > incoming.updatedAt) {
        continue;
      }
    }
    await attemptStore.put(incoming);
    importedAttempts++;
  }

  await settingsStore.put(pkg.settings, SETTINGS_KEY);
  await tx.done;

  return { importedAttempts };
}
