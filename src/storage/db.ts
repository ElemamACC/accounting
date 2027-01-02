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
  examLease: {key: string; value: {attemptId:string; owner:string; expires:number}};
  drafts: {
    key: string;
    value: AttemptDraftRecord;
  };
}

const DB_NAME = 'accounting-trainer-db';
const DB_VERSION = 3;
const SETTINGS_KEY = 'user-settings';

const tabOwner = globalThis.crypto.randomUUID();
const examChannel = typeof window !== 'undefined' && typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('elemamacc-exam-v4') : null;
export function subscribeExamChanges(callback:()=>void):()=>void {
  if (!examChannel) return ()=>{};
  examChannel.addEventListener('message',callback);
  return ()=>examChannel.removeEventListener('message',callback);
}
export async function hasOpenExam():Promise<boolean> {
  return (await listAttempts()).some(a=>a.mode==='exam'&&a.status==='in_progress');
}
export async function claimExam(attemptId:string):Promise<void> {
  const db=await getDb();
  const tx=db.transaction(['attempts','examLease'],'readwrite');
  const candidate=await tx.objectStore('attempts').get(attemptId);
  const store=tx.objectStore('examLease');
  const lease=await store.get('active');
  if (!candidate || candidate.mode!=='exam' || candidate.status!=='in_progress' || (lease&&lease.expires>Date.now()&&lease.owner!==tabOwner)) { await tx.done; throw new Error('Exam is not available in this tab'); }
  await store.put({attemptId,owner:tabOwner,expires:Date.now()+45000},'active');
  await tx.done;
}
export async function beginAttempt(attempt:AttemptRecord):Promise<void> {
  const {validateAttemptRecord}=await import('../domain/attemptValidation.js');
  if (!validateAttemptRecord(attempt).ok) throw new Error('Invalid attempt');
  const db=await getDb();
  const tx=db.transaction(['attempts','examLease'],'readwrite');
  const store=tx.objectStore('attempts');
  if ((await store.getAll()).some(a=>a.mode==='exam'&&a.status==='in_progress')) { await tx.done; throw new Error('An exam is already open'); }
  await store.add(attempt);
  if (attempt.mode==='exam') await tx.objectStore('examLease').put({attemptId:attempt.attemptId,owner:tabOwner,expires:Date.now()+45000},'active');
  await tx.done; examChannel?.postMessage('changed');
}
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
        if (!db.objectStoreNames.contains('examLease')) db.createObjectStore('examLease');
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
  const tx = db.transaction(['attempts','examLease'],'readwrite');
  const store=tx.objectStore('attempts');
  const existing=await store.get(attempt.attemptId);
  if (attempt.rubricVersion==='4.0.0' && attempt.mode==='exam') {
    const leaseStore=tx.objectStore('examLease');
    const lease=await leaseStore.get('active');
    if (!existing || existing.status==='completed' || !lease || lease.owner!==tabOwner || lease.attemptId!==attempt.attemptId || lease.expires<=Date.now() || existing.answers.some((a,i)=>JSON.stringify(a)!==JSON.stringify(attempt.answers[i]))) { await tx.done; throw new Error('Exam write conflict'); }
    if (attempt.status==='completed') await leaseStore.delete('active');
    else await leaseStore.put({attemptId:attempt.attemptId,owner:tabOwner,expires:Date.now()+45000},'active');
  }
  await store.put(attempt);
  await tx.done;
  examChannel?.postMessage('changed');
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
  const existing = await tx.objectStore('attempts').get(attemptId);
  if (existing?.mode==='exam' && existing.status==='in_progress') { await tx.done; throw new Error('Cannot delete open exam'); }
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
  for(const incoming of pkg.attempts){
    if(incoming.rubricVersion!=='4.0.0'){incoming.rubricVersion='legacy-import-unverified';continue;}
    const {fetchPackageCatalog,loadVerifiedProject}=await import('./packageStore.js');
    const catalog=await fetchPackageCatalog();
    const meta=catalog.packages.find(p=>p.id===incoming.projectId&&p.version===incoming.projectVersion);
    if(!meta)throw new Error('Imported project version unavailable for validation');
    const project=await loadVerifiedProject(meta.path,incoming.projectVersion);
    if(JSON.stringify(incoming.stepIds)!==JSON.stringify(project.steps.map(st=>st.id)))throw new Error('Imported attempt steps differ from package');
    const {gradeStepResponse,computeWeightedAttemptScore}=await import('../domain/engine.js');
    const prior:import('../domain/types.js').JournalLine[][]=[];
    for(const answer of incoming.answers){
      const step=project.steps.find(s=>s.id===answer.stepId);
      if(!step)throw new Error('Unknown imported step');
      const kind=step.stage==='adjustment'?'journal':step.stage;
      if(answer.response.kind!==kind)throw new Error('Invalid response kind');
      const doc=project.documents.find(d=>d.id===step.documentId);
      const inspection=step.documentId?project.steps.find(st=>st.stage==='document'&&st.documentId===step.documentId):undefined;
      const gate=inspection&&kind==='journal'?incoming.answers.find(a=>a.stepId===inspection.id):undefined;
      const grade=inspection&&kind==='journal'&&(!gate||gate.score!==100||gate.response.kind!=='document'||gate.response.decision!=='accept')?0:gradeStepResponse(step,answer.response,project.accounts,doc,prior).score;
      if(grade!==answer.score)throw new Error('Imported grade is not reproducible');
      if(grade===100&&answer.response.kind==='journal')prior.push(answer.response.lines);
    }
    if(incoming.status==='completed'&&computeWeightedAttemptScore(project.steps,incoming.answers)!==incoming.finalScore)throw new Error('Imported final grade is not reproducible');
  }
  const db = await getDb();
  const tx = db.transaction(['attempts', 'settings', 'drafts'], 'readwrite');
  const attemptStore = tx.objectStore('attempts');
  const settingsStore = tx.objectStore('settings');
  const draftStore = tx.objectStore('drafts');

  if ((await attemptStore.getAll()).some(a=>a.mode==='exam'&&a.status==='in_progress')) { await tx.done; throw new Error('Cannot import during an open exam'); }
  if (pkg.attempts.some(a=>a.mode==='exam'&&a.status==='in_progress')) { await tx.done; throw new Error('Open examination backups require explicit recovery'); }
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

  examChannel?.postMessage('changed');
  return { importedAttempts };
}