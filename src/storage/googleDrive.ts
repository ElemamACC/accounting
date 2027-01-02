import { fetchWithDeadline } from '../services/deadline.js';
import type { BackupPackage } from '../domain/types.js';
import { exportBackup, importBackup, hasOpenExam } from './db.js';

const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.appdata';
const BACKUP_NAME = 'elemamacc-progress-v2.json';
const IDENTITY_SCRIPT_URL = 'https://accounts.google.com/gsi/client';
let googleIdentityLoad: Promise<void> | null = null;

export async function loadGoogleIdentityServices(): Promise<void> {
  if (typeof window === 'undefined') throw new Error('Google Drive sign-in requires a browser.');
  if (window.google?.accounts.oauth2) return;
  if (!googleIdentityLoad) {
    googleIdentityLoad = new Promise<void>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = IDENTITY_SCRIPT_URL;
      script.async = true;
      script.defer = true;
      script.dataset.googleIdentityServices = 'true';
      script.onload = () => {
        if (window.google?.accounts.oauth2) resolve();
        else reject(new Error('Google sign-in library loaded without the OAuth client.'));
      };
      script.onerror = () => {
        script.remove();
        reject(new Error('Google sign-in library failed to load.'));
      };
      document.head.appendChild(script);
    }).catch((error: unknown) => {
      googleIdentityLoad = null;
      throw error;
    });
  }
  await googleIdentityLoad;
}

export async function requestGoogleDriveAccessToken(clientId: string): Promise<string> {
  if (!clientId) throw new Error('Google Drive is not configured for this site.');
  await loadGoogleIdentityServices();
  return new Promise<string>((resolve, reject) => {
    const client = window.google!.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: DRIVE_SCOPE,
      callback: (response) => {
        if (response.error || !response.access_token) {
          reject(new Error(response.error_description ?? response.error ?? 'Google sign-in failed.'));
          return;
        }
        resolve(response.access_token);
      },
      error_callback: (error) => {
        reject(new Error(error.message ?? error.type ?? 'Google sign-in failed.'));
      }
    });
    client.requestAccessToken({ prompt: 'consent' });
  });
}

async function checkedJson<T>(response: Response, description: string): Promise<T> {
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`${description} failed (HTTP ${response.status})${detail ? `: ${detail}` : ''}`);
  }
  return (await response.json()) as T;
}

export async function syncBackupWithGoogleDrive(
  accessToken: string,
  fetcher: typeof fetch = globalThis.fetch
): Promise<{ importedAttempts: number; uploadedAt: string }> {
  if (await hasOpenExam()) throw new Error('Sync prohibited during examination');
  const headers = { Authorization: `Bearer ${accessToken}` };
  const listUrl = new URL('https://www.googleapis.com/drive/v3/files');
  listUrl.searchParams.set('spaces', 'appDataFolder');
  listUrl.searchParams.set('fields', 'files(id,name)');
  const listed = await checkedJson<{ files?: { id: string; name: string }[] }>(
    await fetchWithDeadline(fetcher, listUrl, { headers }),
    'Google Drive file listing'
  );
  if (!Array.isArray(listed.files)) throw new Error('Google Drive returned an invalid file list.');
  const remoteFile = listed.files.find((file) => file.name === BACKUP_NAME);
  let importedAttempts = 0;
  if (remoteFile) {
    const remote = await checkedJson<unknown>(
      await fetchWithDeadline(fetcher, 
        `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(remoteFile.id)}?alt=media`,
        { headers }
      ),
      'Google Drive backup download'
    );
    const result = await importBackup(remote, 'merge');
    importedAttempts = result.importedAttempts;
  }

  if (await hasOpenExam()) throw new Error('Sync prohibited during examination');
  const backup: BackupPackage = await exportBackup();
  const body = JSON.stringify(backup);
  if (remoteFile) {
    await checkedJson<unknown>(
      await fetchWithDeadline(fetcher, 
        `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(remoteFile.id)}?uploadType=media`,
        {
          method: 'PATCH',
          headers: { ...headers, 'Content-Type': 'application/json' },
          body
        }
      ),
      'Google Drive backup update'
    );
  } else {
    const boundary = `elemamacc-${crypto.randomUUID()}`;
    const metadata = JSON.stringify({
      name: BACKUP_NAME,
      mimeType: 'application/json',
      parents: ['appDataFolder']
    });
    const multipartBody = [
      `--${boundary}`,
      'Content-Type: application/json; charset=UTF-8',
      '',
      metadata,
      `--${boundary}`,
      'Content-Type: application/json; charset=UTF-8',
      '',
      body,
      `--${boundary}--`,
      ''
    ].join('\r\n');
    await checkedJson<unknown>(
      await fetchWithDeadline(fetcher, 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
        method: 'POST',
        headers: { ...headers, 'Content-Type': `multipart/related; boundary=${boundary}` },
        body: multipartBody
      }),
      'Google Drive backup creation'
    );
  }
  return { importedAttempts, uploadedAt: backup.exportedAt };
}