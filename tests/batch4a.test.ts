import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_RUNTIME_CONFIG,
  canDeletePackageVersion,
  computeSha256Hex,
  mergeRuntimeConfigSafely,
  validateAppRuntimeConfig,
  validatePackageCatalog
} from '../src/domain/packagesConfig.js';
import { getAttemptStepIds, migrateAttemptRecord } from '../src/domain/migrations.js';
import {
  getTotalInstalledBytes,
  installPackageAtomically,
  listInstalledPackages,
  removeInstalledPackage
} from '../src/storage/packageStore.js';
import type { AttemptRecord } from '../src/domain/types.js';

const rawConfig = JSON.parse(
  readFileSync(resolve(process.cwd(), 'public/config.json'), 'utf-8')
);
const rawCatalog = JSON.parse(
  readFileSync(resolve(process.cwd(), 'public/catalog.json'), 'utf-8')
);
const rawServiceProjectText = readFileSync(
  resolve(process.cwd(), 'public/content/project-service-01.json'),
  'utf-8'
);

function createMemoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
    clear: () => store.clear()
  };
}

describe('Batch 4A: On-Demand Packages, Atomic Cache & Safe config.json', () => {
  beforeEach(() => {
    const data=new Map<string,Response>();
    vi.stubGlobal('caches',{open:async()=>({put:async(key:string,res:Response)=>{data.set(key,res.clone());},match:async(key:string)=>data.get(key)?.clone(),delete:async(key:string)=>data.delete(key)})});

    Object.defineProperty(globalThis, 'localStorage', {
      value: createMemoryStorage(),
      configurable: true
    });
  });

  it('validates public/config.json and public/catalog.json against strict schema bounds', () => {
    const cfgCheck = validateAppRuntimeConfig(rawConfig);
    expect(cfgCheck.ok).toBe(true);

    const catCheck = validatePackageCatalog(rawCatalog);
    expect(catCheck.ok).toBe(true);
    if (!catCheck.ok) return;
    expect(catCheck.data.packages.length).toBeGreaterThanOrEqual(3);

    const placeholderCatalog = structuredClone(rawCatalog);
    placeholderCatalog.packages[0].sha256 = 'computed-at-runtime-or-verified-by-schema';
    expect(validatePackageCatalog(placeholderCatalog).ok).toBe(false);
  });

  it('pins ordered step IDs while retaining the legacy v1 stage selection', () => {
    const project = JSON.parse(rawServiceProjectText);
    const stepIds = getAttemptStepIds(project, '1.0.0');
    expect(stepIds.length).toBeGreaterThan(0);
    expect(
      project.steps
        .filter((step: { stage: string }) => step.stage === 'journal' || step.stage === 'adjustment')
        .map((step: { id: string }) => step.id)
    ).toEqual(stepIds);

    const migrated = migrateAttemptRecord(
      {
        schemaVersion: 1,
        attemptId: 'legacy',
        projectId: project.id,
        projectVersion: '1.0.0',
        rubricVersion: '1.0.0',
        mode: 'practice',
        status: 'in_progress',
        startedAt: '2026-01-01T00:00:00Z',
        updatedAt: '2026-01-01T00:00:00Z',
        answers: [],
        finalScore: null
      },
      project
    );
    expect(migrated.stepIds).toEqual(stepIds);
  });

  it('rejects malformed or out-of-bounds config.json and preserves the last valid config', () => {
    const validFirst = mergeRuntimeConfigSafely(DEFAULT_RUNTIME_CONFIG, rawConfig);
    expect(validFirst.updated).toBe(true);

    const brokenOutOfBounds = {
      ...rawConfig,
      limits: {
        maxDecimalPlaces: 99,
        minPassScore: -10,
        requiredDistinctProjectsForLevel: 0
      }
    };
    const rejected = mergeRuntimeConfigSafely(validFirst.config, brokenOutOfBounds);
    expect(rejected.updated).toBe(false);
    expect(rejected.config.contentVersion).toBe(validFirst.config.contentVersion);
    expect(rejected.config.limits.maxDecimalPlaces).toBe(6);
  });

  it('accepts optional privacy integrations only with safe public configuration', () => {
    const legacyConfig = { ...rawConfig } as Record<string, unknown>;
    delete legacyConfig.integrations;
    const legacyResult = validateAppRuntimeConfig(legacyConfig);
    expect(legacyResult.ok).toBe(true);
    if (legacyResult.ok) {
      expect(legacyResult.data.integrations.feedbackUrl).toBe('');
    }

    const configWithIntegrations = {
      ...rawConfig,
      integrations: {
        googleDriveClientId: 'example.apps.googleusercontent.com',
        cloudflareAnalyticsToken: '0123456789abcdef',
        feedbackUrl: 'https://example.test/feedback'
      }
    };
    const accepted = validateAppRuntimeConfig(configWithIntegrations);
    expect(accepted.ok).toBe(true);
    if (accepted.ok) {
      expect(accepted.data.integrations.googleDriveClientId).toBe(
        'example.apps.googleusercontent.com'
      );
    }

    expect(
      validateAppRuntimeConfig({
        ...configWithIntegrations,
        integrations: { ...configWithIntegrations.integrations, feedbackUrl: 'javascript:alert(1)' }
      }).ok
    ).toBe(false);
    expect(
      validateAppRuntimeConfig({
        ...configWithIntegrations,
        integrations: { ...configWithIntegrations.integrations, cloudflareAnalyticsToken: 'short' }
      }).ok
    ).toBe(false);
  });

  it('installs a package atomically after SHA-256 and schema verification, and leaves no partial state when interrupted', async () => {
    const realHash = await computeSha256Hex(rawServiceProjectText);
    const pkgMeta = {
      id: 'service-01',
      version: '2.1.0',
      type: 'service' as const,
      path: './content/project-service-01.json',
      sizeBytes: new TextEncoder().encode(rawServiceProjectText).length,
      sha256: realHash,
      title: { ar: 'خدمي', en: 'Service' },
      description: { ar: 'وصف', en: 'Desc' }
    };

    // Simulate interrupted/truncated download
    const interruptedFetch = (async () =>
      new Response(rawServiceProjectText.slice(0, 120), { status: 200 })) as unknown as typeof fetch;

    const failRes = await installPackageAtomically(pkgMeta, interruptedFetch);
    expect(failRes.ok).toBe(false);
    expect(listInstalledPackages()).toHaveLength(0);
    expect(getTotalInstalledBytes()).toBe(0);

    // Simulate complete valid download
    const okFetch = (async () =>
      new Response(rawServiceProjectText, { status: 200 })) as unknown as typeof fetch;

    const mismatchRes = await installPackageAtomically(
      { ...pkgMeta, sha256: '0'.repeat(64) },
      okFetch
    );
    expect(mismatchRes.ok).toBe(false);
    expect(listInstalledPackages()).toHaveLength(0);

    const okRes = await installPackageAtomically(pkgMeta, okFetch);
    expect(okRes.ok).toBe(true);
    expect(listInstalledPackages()).toHaveLength(1);
    expect(getTotalInstalledBytes()).toBeGreaterThan(0);

    let downloadCount = 0;
    const staleThenFreshFetch = (async () => {
      downloadCount += 1;
      return new Response(
        downloadCount === 1 ? '{"stale":true}' : rawServiceProjectText,
        { status: 200 }
      );
    }) as unknown as typeof fetch;
    const update = vi.fn(async () => undefined);
    vi.stubGlobal('navigator', {
      serviceWorker: {
        getRegistration: async () => ({ update })
      }
    });
    try {
      const retried = await installPackageAtomically(pkgMeta, staleThenFreshFetch);
      expect(retried.ok).toBe(true);
      expect(downloadCount).toBe(2);
      expect(update).toHaveBeenCalledTimes(1);
      expect(listInstalledPackages()).toHaveLength(1);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('blocks deleting a package version linked to an in-progress attempt, and allows deleting once completed', async () => {
    const realHash = await computeSha256Hex(rawServiceProjectText);
    const pkgMeta = {
      id: 'service-01',
      version: '2.1.0',
      type: 'service' as const,
      path: './content/project-service-01.json',
      sizeBytes: new TextEncoder().encode(rawServiceProjectText).length,
      sha256: realHash,
      title: { ar: 'خدمي', en: 'Service' },
      description: { ar: 'وصف', en: 'Desc' }
    };

    const okFetch = (async () =>
      new Response(rawServiceProjectText, { status: 200 })) as unknown as typeof fetch;
    await installPackageAtomically(pkgMeta, okFetch);

    const activeAttempts: AttemptRecord[] = [
      {
        schemaVersion: 1,
        attemptId: 'att-running',
        projectId: 'service-01',
        projectVersion: '2.1.0',
        rubricVersion: '2.2.0',
        mode: 'exam',
        status: 'in_progress',
        startedAt: '2026-12-24T10:00:00Z',
        updatedAt: '2026-12-24T10:05:00Z',
        answers: [],
        finalScore: null
      }
    ];

    expect(canDeletePackageVersion('service-01', '2.1.0', activeAttempts).allowed).toBe(false);
    const blockedRemove = await removeInstalledPackage('service-01', '2.1.0', activeAttempts);
    expect(blockedRemove.ok).toBe(false);
    expect(listInstalledPackages()).toHaveLength(1);

    const completedAttempts: AttemptRecord[] = [
      { ...activeAttempts[0]!, status: 'completed', finalScore: 92 }
    ];
    const allowedRemove = await removeInstalledPackage('service-01', '2.1.0', completedAttempts);
    expect(allowedRemove.ok).toBe(true);
    expect(listInstalledPackages()).toHaveLength(0);
  });
});