import type { AttemptRecord, LocalizedText } from './types.js';

export interface ConfigAnnouncement {
  id: string;
  active: boolean;
  date: string;
  text: LocalizedText;
}

export interface ConfigTaxRate {
  id: string;
  country: LocalizedText;
  ratePercent: number;
  isHypotheticalTraining: boolean;
  effectiveDate: string;
  verifiedAt: string;
  source: LocalizedText;
}

export interface ConfigPackMeta {
  id: string;
  type: 'service' | 'merchandising' | 'manufacturing';
  version: string;
  path: string;
  estimatedBytes: number;
  status: 'available' | 'planned';
  title: LocalizedText;
}

export interface AppIntegrations {
  googleDriveClientId: string;
  cloudflareAnalyticsToken: string;
  feedbackUrl: string;
  aiProxyUrl?: string;
}

export interface AppRuntimeConfig {
  schemaVersion: number;
  app: string;
  contentVersion: string;
  reviewedAt: string;
  defaultCurrency: {
    code: string;
    minorUnit: number;
  };
  limits: {
    maxDecimalPlaces: number;
    minPassScore: number;
    requiredDistinctProjectsForLevel: number;
  };
  announcements: ConfigAnnouncement[];
  taxRates: ConfigTaxRate[];
  packs: ConfigPackMeta[];
  integrations: AppIntegrations;
}

export interface CatalogPackageItem {
  id: string;
  version: string;
  type: 'service' | 'merchandising' | 'manufacturing';
  path: string;
  sizeBytes: number;
  sha256: string;
  title: LocalizedText;
  description: LocalizedText;
}

export interface PackageCatalog {
  schemaVersion: number;
  app: string;
  generatedAt: string;
  packages: CatalogPackageItem[];
}

export const DEFAULT_RUNTIME_CONFIG: AppRuntimeConfig = {
  schemaVersion: 1,
  app: 'accounting-trainer-pwa',
  contentVersion: '2.0.0',
  reviewedAt: '2026-12-24',
  defaultCurrency: { code: 'LYD', minorUnit: 3 },
  limits: {
    maxDecimalPlaces: 6,
    minPassScore: 50,
    requiredDistinctProjectsForLevel: 3
  },
  announcements: [],
  taxRates: [],
  packs: [],
  integrations: {
    googleDriveClientId: '',
    cloudflareAnalyticsToken: '',
    feedbackUrl: '',
    aiProxyUrl: ''
  }
};

function isLocalizedText(v: unknown): v is LocalizedText {
  if (!v || typeof v !== 'object') return false;
  const obj = v as Record<string, unknown>;
  return (
    typeof obj.ar === 'string' &&
    obj.ar.trim().length > 0 &&
    typeof obj.en === 'string' &&
    obj.en.trim().length > 0
  );
}

function isSafeRelativePath(p: unknown): p is string {
  if (typeof p !== 'string') return false;
  if (!p.startsWith('./content/') || !p.endsWith('.json')) return false;
  if (p.includes('..') || p.includes('//') || p.includes(':')) return false;
  return true;
}

export function validateAppRuntimeConfig(
  raw: unknown
): { ok: true; data: AppRuntimeConfig } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'Config must be a JSON object' };
  }
  const c = raw as Record<string, unknown>;
  if (c.schemaVersion !== 1 || c.app !== 'accounting-trainer-pwa') {
    return { ok: false, error: 'Invalid schemaVersion or app identifier' };
  }
  if (typeof c.contentVersion !== 'string' || !/^\d+\.\d+\.\d+$/.test(c.contentVersion)) {
    return { ok: false, error: 'Invalid contentVersion format' };
  }
  if (typeof c.reviewedAt !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(c.reviewedAt)) {
    return { ok: false, error: 'Invalid reviewedAt date' };
  }

  const curr = c.defaultCurrency as Record<string, unknown> | undefined;
  if (
    !curr ||
    typeof curr.code !== 'string' ||
    !/^[A-Z]{3}$/.test(curr.code) ||
    typeof curr.minorUnit !== 'number' ||
    !Number.isInteger(curr.minorUnit) ||
    curr.minorUnit < 0 ||
    curr.minorUnit > 6
  ) {
    return { ok: false, error: 'Invalid defaultCurrency bounds' };
  }

  const lim = c.limits as Record<string, unknown> | undefined;
  if (
    !lim ||
    typeof lim.maxDecimalPlaces !== 'number' ||
    lim.maxDecimalPlaces < 0 ||
    lim.maxDecimalPlaces > 6 ||
    typeof lim.minPassScore !== 'number' ||
    lim.minPassScore < 1 ||
    lim.minPassScore > 100 ||
    typeof lim.requiredDistinctProjectsForLevel !== 'number' ||
    lim.requiredDistinctProjectsForLevel < 1 ||
    lim.requiredDistinctProjectsForLevel > 20
  ) {
    return { ok: false, error: 'Invalid config limits bounds' };
  }

  if (!Array.isArray(c.announcements) || !Array.isArray(c.taxRates) || !Array.isArray(c.packs)) {
    return { ok: false, error: 'Missing required config arrays' };
  }

  const rawIntegrations =
    c.integrations === undefined ? {} : (c.integrations as Record<string, unknown> | null);
  if (!rawIntegrations || typeof rawIntegrations !== 'object') {
    return { ok: false, error: 'Invalid integrations configuration' };
  }
  const integrations: AppIntegrations = {
    googleDriveClientId:
      typeof rawIntegrations.googleDriveClientId === 'string'
        ? rawIntegrations.googleDriveClientId
        : '',
    cloudflareAnalyticsToken:
      typeof rawIntegrations.cloudflareAnalyticsToken === 'string'
        ? rawIntegrations.cloudflareAnalyticsToken
        : '',
    feedbackUrl:
      typeof rawIntegrations.feedbackUrl === 'string' ? rawIntegrations.feedbackUrl : '',
    aiProxyUrl:
      typeof rawIntegrations.aiProxyUrl === 'string' ? rawIntegrations.aiProxyUrl : ''
  };
  if (
    (rawIntegrations.googleDriveClientId !== undefined &&
      typeof rawIntegrations.googleDriveClientId !== 'string') ||
    (integrations.googleDriveClientId !== '' &&
      !/^[A-Za-z0-9._-]+\.apps\.googleusercontent\.com$/.test(
        integrations.googleDriveClientId
      )) ||
    (rawIntegrations.cloudflareAnalyticsToken !== undefined &&
      typeof rawIntegrations.cloudflareAnalyticsToken !== 'string') ||
    (integrations.cloudflareAnalyticsToken !== '' &&
      !/^[A-Za-z0-9_-]{10,}$/.test(integrations.cloudflareAnalyticsToken)) ||
    (rawIntegrations.feedbackUrl !== undefined &&
      typeof rawIntegrations.feedbackUrl !== 'string') ||
    (rawIntegrations.aiProxyUrl !== undefined &&
      typeof rawIntegrations.aiProxyUrl !== 'string')
  ) {
    return { ok: false, error: 'Invalid integrations configuration values' };
  }
  if (integrations.feedbackUrl !== '') {
    try {
      const feedbackUrl = new URL(integrations.feedbackUrl);
      if (feedbackUrl.protocol !== 'https:' || feedbackUrl.username || feedbackUrl.password) {
        return { ok: false, error: 'Feedback URL must be a public HTTPS URL' };
      }
    } catch {
      return { ok: false, error: 'Feedback URL must be a public HTTPS URL' };
    }
  }
  if (integrations.aiProxyUrl) {
    try {
      const proxyUrl = new URL(integrations.aiProxyUrl);
      if (proxyUrl.protocol !== 'https:' || proxyUrl.username || proxyUrl.password) {
        return { ok: false, error: 'AI proxy URL must be a public HTTPS URL' };
      }
    } catch {
      return { ok: false, error: 'AI proxy URL must be a public HTTPS URL' };
    }
  }

  for (const r of c.taxRates) {
    if (!r || typeof r !== 'object') return { ok: false, error: 'Invalid taxRate entry' };
    const tr = r as Record<string, unknown>;
    if (
      typeof tr.id !== 'string' ||
      !isLocalizedText(tr.country) ||
      typeof tr.ratePercent !== 'number' ||
      tr.ratePercent < 0 ||
      tr.ratePercent > 100 ||
      typeof tr.isHypotheticalTraining !== 'boolean' ||
      typeof tr.effectiveDate !== 'string' ||
      typeof tr.verifiedAt !== 'string' ||
      !isLocalizedText(tr.source)
    ) {
      return { ok: false, error: 'Invalid taxRate fields or bounds' };
    }
  }

  for (const p of c.packs) {
    if (!p || typeof p !== 'object') return { ok: false, error: 'Invalid pack metadata' };
    const pk = p as Record<string, unknown>;
    if (
      typeof pk.id !== 'string' ||
      typeof pk.version !== 'string' ||
      !isSafeRelativePath(pk.path) ||
      typeof pk.estimatedBytes !== 'number' ||
      pk.estimatedBytes <= 0 ||
      pk.estimatedBytes > 50_000_000 ||
      !isLocalizedText(pk.title)
    ) {
      return { ok: false, error: 'Invalid pack metadata fields or path' };
    }
  }

  return {
    ok: true,
    data: { ...(raw as Omit<AppRuntimeConfig, 'integrations'>), integrations }
  };
}

export function mergeRuntimeConfigSafely(
  previousValid: AppRuntimeConfig,
  incomingRaw: unknown
): { config: AppRuntimeConfig; updated: boolean; error?: string } {
  const checked = validateAppRuntimeConfig(incomingRaw);
  if (!checked.ok) {
    return { config: previousValid, updated: false, error: checked.error };
  }
  return { config: checked.data, updated: true };
}

export function validatePackageCatalog(
  raw: unknown
): { ok: true; data: PackageCatalog } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'Catalog must be a JSON object' };
  }
  const cat = raw as Record<string, unknown>;
  if (cat.schemaVersion !== 1 || cat.app !== 'accounting-trainer-pwa') {
    return { ok: false, error: 'Invalid catalog schemaVersion or app' };
  }
  if (!Array.isArray(cat.packages)) {
    return { ok: false, error: 'Catalog packages must be an array' };
  }
  for (const item of cat.packages) {
    if (!item || typeof item !== 'object') return { ok: false, error: 'Invalid catalog item' };
    const pkg = item as Record<string, unknown>;
    if (
      typeof pkg.id !== 'string' ||
      typeof pkg.version !== 'string' ||
      !isSafeRelativePath(pkg.path) ||
      typeof pkg.sizeBytes !== 'number' ||
      pkg.sizeBytes <= 0 ||
      typeof pkg.sha256 !== 'string' ||
      !/^[a-f0-9]{64}$/i.test(pkg.sha256) ||
      !isLocalizedText(pkg.title) ||
      !isLocalizedText(pkg.description)
    ) {
      return { ok: false, error: 'Invalid catalog package fields' };
    }
  }
  return { ok: true, data: raw as PackageCatalog };
}

export function canDeletePackageVersion(
  packageId: string,
  version: string,
  attempts: AttemptRecord[]
): { allowed: boolean; reason?: string } {
  const lockedByInProgress = attempts.some(
    (a) =>
      a.projectId === packageId &&
      a.projectVersion === version &&
      a.status === 'in_progress'
  );
  if (lockedByInProgress) {
    return {
      allowed: false,
      reason: 'Cannot delete package version linked to an in-progress attempt'
    };
  }
  return { allowed: true };
}

export async function computeSha256Hex(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(text);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}
