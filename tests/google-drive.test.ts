import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getSettings,
  resetDbConnection
} from '../src/storage/db.js';
import { syncBackupWithGoogleDrive } from '../src/storage/googleDrive.js';

describe('optional Google Drive appDataFolder backup sync', () => {
  beforeEach(async () => {
    await resetDbConnection();
    indexedDB.deleteDatabase('accounting-trainer-db');
  });

  it('creates a private appDataFolder backup when none exists', async () => {
    const calls: { url: string; init?: RequestInit }[] = [];
    const fetcher = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      calls.push({ url, init });
      if (url.includes('/drive/v3/files?')) {
        return new Response('{"files":[]}', { status: 200 });
      }
      return new Response('{"id":"backup-id"}', { status: 200 });
    });

    const result = await syncBackupWithGoogleDrive('test-token', fetcher);

    expect(result.importedAttempts).toBe(0);
    expect(calls).toHaveLength(2);
    expect(calls[0]?.url).toContain('spaces=appDataFolder');
    expect(calls[1]?.url).toContain('uploadType=multipart');
    expect(calls[1]?.init?.body).toContain('"parents":["appDataFolder"]');
    expect(calls[1]?.init?.body).toContain('"app":"accounting-trainer-pwa"');
  });

  it('imports the remote backup into local state and updates the same file', async () => {
    const remoteBackup = {
      app: 'accounting-trainer-pwa',
      schemaVersion: 1,
      exportedAt: '2027-01-01T00:00:00.000Z',
      attempts: [],
      settings: { lang: 'en', displayCurrency: 'LYD', decimalPlaces: 3 }
    };
    const calls: { url: string; init?: RequestInit }[] = [];
    const fetcher = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      calls.push({ url, init });
      if (url.includes('/drive/v3/files?')) {
        return new Response(
          '{"files":[{"id":"existing-id","name":"elemamacc-progress-v2.json"}]}',
          { status: 200 }
        );
      }
      if (url.includes('alt=media')) {
        return new Response(JSON.stringify(remoteBackup), { status: 200 });
      }
      return new Response('{"id":"existing-id"}', { status: 200 });
    });

    const result = await syncBackupWithGoogleDrive('test-token', fetcher);

    expect(result.importedAttempts).toBe(0);
    expect(calls).toHaveLength(3);
    expect(calls[2]?.url).toContain('/existing-id?uploadType=media');
    expect(calls[2]?.init?.method).toBe('PATCH');
    expect(await getSettings()).toEqual(remoteBackup.settings);
  });

  it('does not continue when Drive denies access', async () => {
    const fetcher = vi.fn(async () => new Response('denied', { status: 403 }));
    await expect(syncBackupWithGoogleDrive('test-token', fetcher)).rejects.toThrow('HTTP 403');
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
});
