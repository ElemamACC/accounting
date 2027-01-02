import { fetchWithDeadline } from '../services/deadline.js';
import type { AttemptRecord, ProjectPackage } from '../domain/types.js';
import { validateProjectPackage } from '../domain/projectValidation.js';
import {
  DEFAULT_RUNTIME_CONFIG,
  canDeletePackageVersion,
  computeSha256Hex,
  mergeRuntimeConfigSafely,
  validatePackageCatalog,
  type AppRuntimeConfig,
  type CatalogPackageItem,
  type PackageCatalog
} from '../domain/packagesConfig.js';

export const PACKAGES_CACHE_NAME = 'elemamacc-packages-v1';
const CONFIG_STORAGE_KEY = 'elemamacc-runtime-config-v1';
const INSTALLED_META_KEY = 'elemamacc-installed-packages-v1';

export interface InstalledPackageRecord {
  id: string;
  version: string;
  path: string;
  sizeBytes: number;
  sha256: string;
  installedAt: string;
}

export function loadLastValidRuntimeConfig(): AppRuntimeConfig {
  try {
    if (typeof localStorage === 'undefined') return DEFAULT_RUNTIME_CONFIG;
    const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
    if (!raw) return DEFAULT_RUNTIME_CONFIG;
    const parsed: unknown = JSON.parse(raw);
    const merged = mergeRuntimeConfigSafely(DEFAULT_RUNTIME_CONFIG, parsed);
    return merged.config;
  } catch {
    return DEFAULT_RUNTIME_CONFIG;
  }
}

export async function refreshRuntimeConfig(
  fetcher: typeof fetch = globalThis.fetch
): Promise<{ config: AppRuntimeConfig; updated: boolean; error?: string }> {
  const prev = loadLastValidRuntimeConfig();
  try {
    const res = await fetchWithDeadline(fetcher,'./config.json', { cache: 'no-store' });
    if (!res.ok) {
      return { config: prev, updated: false, error: `HTTP ${res.status}` };
    }
    const json: unknown = await res.json();
    const merged = mergeRuntimeConfigSafely(prev, json);
    if (merged.updated && typeof localStorage !== 'undefined') {
      localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(merged.config));
    }
    return merged;
  } catch (err) {
    return {
      config: prev,
      updated: false,
      error: err instanceof Error ? err.message : 'Network error'
    };
  }
}

export async function fetchPackageCatalog(
  fetcher: typeof fetch = globalThis.fetch
): Promise<PackageCatalog> {
  const res = await fetchWithDeadline(fetcher,'./catalog.json');
  if (!res.ok) {
    throw new Error(`Failed to fetch catalog: HTTP ${res.status}`);
  }
  const json: unknown = await res.json();
  const checked = validatePackageCatalog(json);
  if (!checked.ok) {
    throw new Error(`Invalid catalog: ${checked.error}`);
  }
  return checked.data;
}

export function listInstalledPackages(): InstalledPackageRecord[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(INSTALLED_META_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as InstalledPackageRecord[]) : [];
  } catch {
    return [];
  }
}

function saveInstalledPackages(list: InstalledPackageRecord[]): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(INSTALLED_META_KEY, JSON.stringify(list));
}

export function getTotalInstalledBytes(): number {
  return listInstalledPackages().reduce((sum, item) => sum + item.sizeBytes, 0);
}

export async function installPackageAtomically(
  pkgMeta: CatalogPackageItem,
  fetcher: typeof fetch = globalThis.fetch,
  cacheStorage?: CacheStorage
): Promise<{ ok: true; project: ProjectPackage } | { ok: false; error: string }> {
  return installPackageAttempt(pkgMeta, fetcher, cacheStorage, 0);
}

async function installPackageAttempt(
  pkgMeta: CatalogPackageItem,
  fetcher: typeof fetch,
  cacheStorage: CacheStorage | undefined,
  validationRetry: number
): Promise<{ ok: true; project: ProjectPackage } | { ok: false; error: string }> {
  const retryAfterValidationFailure = async (
    error: string
  ): Promise<{ ok: true; project: ProjectPackage } | { ok: false; error: string }> => {
    if (validationRetry > 0) return { ok: false, error };
    try {
      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        const registration = await navigator.serviceWorker.getRegistration();
        await registration?.update();
      }
    } catch (updateError) {
      console.error('Service worker update failed before package validation retry', updateError);
    }
    return installPackageAttempt(pkgMeta, fetcher, cacheStorage, validationRetry + 1);
  };

  try {
    if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
      const estimate=await navigator.storage.estimate();
      if(estimate.quota!==undefined&&estimate.usage!==undefined&&estimate.quota-estimate.usage < pkgMeta.sizeBytes*2) return {ok:false,error:'Insufficient offline storage'};
    }
    const requestUrl = validationRetry === 0
      ? pkgMeta.path
      : `${pkgMeta.path}?refresh=${Date.now()}`;
    const res = await fetchWithDeadline(fetcher,requestUrl, {
      cache: validationRetry === 0 ? 'default' : 'no-store'
    });
    if (!res.ok) {
      return { ok: false, error: `Download interrupted or failed (HTTP ${res.status})` };
    }
    const rawText = await res.text();
    if (!rawText || rawText.trim().length === 0) {
      return { ok: false, error: 'Downloaded payload is empty (interrupted)' };
    }

    if (new TextEncoder().encode(rawText).length!==pkgMeta.sizeBytes) return retryAfterValidationFailure('Package byte length mismatch');
    const actualHash = await computeSha256Hex(rawText);
    if (!/^[a-f0-9]{64}$/i.test(pkgMeta.sha256)) {
      return retryAfterValidationFailure('Catalog package is missing a valid SHA-256 digest');
    }
    if (actualHash.toLowerCase() !== pkgMeta.sha256.toLowerCase()) {
      return retryAfterValidationFailure('SHA-256 integrity mismatch; package rejected');
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      return retryAfterValidationFailure('Incomplete or malformed JSON payload');
    }

    const validSchema = validateProjectPackage(parsed);
    if (!validSchema.ok) {
      return retryAfterValidationFailure(
        `Schema validation failed: ${validSchema.errors.join(', ')}`
      );
    }

    if (validSchema.data.id !== pkgMeta.id || validSchema.data.version !== pkgMeta.version) {
      return { ok: false, error: 'Package ID or version does not match catalog metadata' };
    }

    const cachesApi = cacheStorage ?? (typeof caches !== 'undefined' ? caches : undefined);
    if (cachesApi) {
      const cache = await cachesApi.open(PACKAGES_CACHE_NAME);
      const cachedResponse = new Response(rawText, {
        headers: { 'Content-Type': 'application/json; charset=utf-8' }
      });
      const key=keyFor(pkgMeta);
      await cache.put(key, cachedResponse);
      if (!await cache.match(key)) throw new Error('Offline storage did not persist');
    } else { return {ok:false,error:'Cache API unavailable'}; }

    const byteSize = new TextEncoder().encode(rawText).byteLength;
    const current = listInstalledPackages().filter(
      (p) => !(p.id === pkgMeta.id && p.version === pkgMeta.version)
    );
    current.push({
      id: pkgMeta.id,
      version: pkgMeta.version,
      path: pkgMeta.path,
      sizeBytes: byteSize,
      sha256: actualHash,
      installedAt: new Date().toISOString()
    });
    try {saveInstalledPackages(current);} catch(e) {if(cachesApi){const cache=await cachesApi.open(PACKAGES_CACHE_NAME);await cache.delete(keyFor(pkgMeta));}throw e;}

    return { ok: true, project: validSchema.data };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Download interrupted'
    };
  }
}

export async function removeInstalledPackage(
  packageId: string,
  version: string,
  attempts: AttemptRecord[],
  cacheStorage?: CacheStorage
): Promise<{ ok: true } | { ok: false; error: string }> {
  const guard = canDeletePackageVersion(packageId, version, attempts);
  if (!guard.allowed) {
    return { ok: false, error: guard.reason ?? 'Package is in use' };
  }

  const all = listInstalledPackages();
  const target = all.find((p) => p.id === packageId && p.version === version);
  if (!target) {
    return { ok: true };
  }

  const cachesApi = cacheStorage ?? (typeof caches !== 'undefined' ? caches : undefined);
  if (cachesApi) {
    const cache = await cachesApi.open(PACKAGES_CACHE_NAME);
    await cache.delete(keyFor(target));
  }

  saveInstalledPackages(all.filter((p) => !(p.id === packageId && p.version === version)));
  return { ok: true };
}
function keyFor(meta: Pick<CatalogPackageItem,'path'|'version'|'sha256'>):string {
 const separator=meta.path.includes('?')?'&':'?';
 return meta.path+separator+'version='+encodeURIComponent(meta.version)+'&sha256='+meta.sha256;
}
export async function loadVerifiedProject(path:string,version?:string):Promise<ProjectPackage>{
 let catalog:PackageCatalog;
 try {catalog=await fetchPackageCatalog(); if(typeof localStorage!=='undefined')localStorage.setItem('elemamacc-verified-catalog-v4',JSON.stringify(catalog));}
 catch(e) {const cached=typeof localStorage!=='undefined'?localStorage.getItem('elemamacc-verified-catalog-v4'):null;if(!cached)throw e;const result=validatePackageCatalog(JSON.parse(cached));if(!result.ok)throw e;catalog=result.data;}
 const current=catalog.packages.find(item=>item.path===path);
 const meta=version?catalog.packages.find(item=>item.id===current?.id&&item.version===version):current;
 if(!meta)throw new Error('Project version not found in catalog');
 const verify=async(response:Response):Promise<ProjectPackage>=>{
  if(!response.ok) throw new Error('Project download failed');
  const raw=await response.text();
  if(new TextEncoder().encode(raw).length!==meta.sizeBytes||await computeSha256Hex(raw)!==meta.sha256)throw new Error('Project integrity check failed');
  const checked=validateProjectPackage(JSON.parse(raw));
  if(!checked.ok||checked.data.id!==meta.id||checked.data.version!==meta.version)throw new Error('Project schema or identity invalid');
  return checked.data;
 };
 if(typeof caches!=='undefined'){
  const cached=await (await caches.open(PACKAGES_CACHE_NAME)).match(keyFor(meta));
  if(cached){try{return await verify(cached);}catch{await (await caches.open(PACKAGES_CACHE_NAME)).delete(keyFor(meta));}}
 }
 return verify(await fetchWithDeadline(fetch,meta.path,{cache:'no-cache'}));
}
