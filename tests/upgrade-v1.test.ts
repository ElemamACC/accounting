import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { getAttemptStepIds, migrateAttemptRecord } from '../src/domain/migrations.js';
import { validateBackupPackage, validateProjectPackage } from '../src/domain/schemas.js';
import type { AttemptRecord } from '../src/domain/types.js';

describe('v1.0.0 upgrade compatibility', () => {
  it('ships v2 metadata and complete social preview tags without placeholder URLs', () => {
    const indexHtml = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');
    const packageJson = JSON.parse(
      readFileSync(resolve(process.cwd(), 'package.json'), 'utf8')
    ) as { version: string };
    expect(packageJson.version).toBe('2.0.0');
    expect(indexHtml).toContain('property="og:title"');
    expect(indexHtml).toContain('property="og:description"');
    expect(indexHtml).toContain('property="og:url"');
    expect(indexHtml).toContain('property="og:image"');
    expect(indexHtml).toContain('rel="canonical"');
    expect(indexHtml).not.toContain('https://github.io');
  });

  it('preserves completed v1 answers and pins the historical step sequence', () => {
    const rawProject = JSON.parse(
      readFileSync(resolve(process.cwd(), 'public/content/project-service-01.json'), 'utf8')
    ) as unknown;
    const checkedProject = validateProjectPackage(rawProject);
    expect(checkedProject.ok).toBe(true);
    if (!checkedProject.ok) return;
    const project = checkedProject.data;
    const legacyAttempt: AttemptRecord = {
      schemaVersion: 1,
      attemptId: 'legacy-v1-attempt',
      projectId: project.id,
      projectVersion: '1.0.0',
      rubricVersion: '1.0.0',
      mode: 'exam',
      status: 'completed',
      startedAt: '2026-01-01T10:00:00.000Z',
      updatedAt: '2026-01-01T11:00:00.000Z',
      answers: [
        {
          stepId: 'legacy-journal-step',
          tryNo: 1,
          response: {
            kind: 'journal',
            lines: [{ account: '1010', side: 'debit', amount: 125000 }]
          },
          score: 80
        }
      ],
      finalScore: 80
    };

    const migrated = migrateAttemptRecord(legacyAttempt, project);

    expect(migrated.answers).toEqual(legacyAttempt.answers);
    expect(migrated.finalScore).toBe(80);
    expect(migrated.projectVersion).toBe('1.0.0');
    expect(migrated.stepIds).toEqual(
      project.steps
        .filter((step) => step.stage === 'journal' || step.stage === 'adjustment')
        .map((step) => step.id)
    );
    expect(getAttemptStepIds(project, '1.0.0')).toEqual(migrated.stepIds);
  });

  it('continues to accept a v1 backup without dropping attempts or settings', () => {
    const legacyBackup = {
      app: 'accounting-trainer-pwa',
      schemaVersion: 1,
      exportedAt: '2026-01-01T12:00:00.000Z',
      attempts: [
        {
          schemaVersion: 1,
          attemptId: 'legacy-backup-attempt',
          projectId: 'service-01',
          projectVersion: '1.0.0',
          rubricVersion: '1.0.0',
          mode: 'practice',
          status: 'completed',
          startedAt: '2026-01-01T10:00:00.000Z',
          updatedAt: '2026-01-01T11:00:00.000Z',
          answers: [],
          finalScore: 75
        }
      ],
      settings: { lang: 'ar', displayCurrency: 'LYD', decimalPlaces: 3 }
    };
    const checked = validateBackupPackage(legacyBackup);
    expect(checked.ok).toBe(true);
    if (checked.ok) {
      expect(checked.data.attempts[0]?.attemptId).toBe('legacy-backup-attempt');
      expect(checked.data.attempts[0]?.finalScore).toBe(75);
      expect(checked.data.settings).toEqual(legacyBackup.settings);
    }
  });
});
