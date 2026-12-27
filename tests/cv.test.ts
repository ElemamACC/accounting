import { describe, expect, it } from 'vitest';
import { createEmptyCVProfile, parseCVBackup, serializeCVBackup } from '../src/domain/cv/profile.js';
import { requestCVSuggestion } from '../src/services/cloudProxy.js';
import { DEFAULT_RUNTIME_CONFIG, validateAppRuntimeConfig } from '../src/domain/packagesConfig.js';

describe('private CV backup', () => {
  it('round-trips an Elemam backup without losing fields', () => {
    const profile = { ...createEmptyCVProfile(), fullName: 'Sample User', skills: ['Ledger review'] };
    expect(parseCVBackup(JSON.parse(serializeCVBackup(profile)))).toEqual(profile);
  });

  it('rejects malformed or oversized backups', () => {
    expect(() => parseCVBackup({ schemaVersion: 1, skills: [], fullName: 9 })).toThrow();
  });
});

describe('optional CV writing proxy', () => {
  it('requires explicit consent before network access', async () => {
    let called = false;
    await expect(requestCVSuggestion(
      'https://proxy.example.test/cv',
      'Example text',
      false,
      async () => { called = true; return new Response('{}'); }
    )).rejects.toThrow(/Consent/);
    expect(called).toBe(false);
  });

  it('accepts a secure proxy endpoint and rejects insecure endpoints', () => {
    const valid = validateAppRuntimeConfig({
      ...DEFAULT_RUNTIME_CONFIG,
      integrations: { ...DEFAULT_RUNTIME_CONFIG.integrations, aiProxyUrl: 'https://proxy.example.test/cv' }
    });
    const insecure = validateAppRuntimeConfig({
      ...DEFAULT_RUNTIME_CONFIG,
      integrations: { ...DEFAULT_RUNTIME_CONFIG.integrations, aiProxyUrl: 'http://proxy.example.test/cv' }
    });
    expect(valid.ok).toBe(true);
    expect(insecure.ok).toBe(false);
  });
});
