import {
  fetchPackageCatalog,
  installPackageAtomically
} from './packageStore.js';
import type { CatalogPackageItem } from '../domain/packagesConfig.js';

export const LIBRARY_CACHE_NAME = 'elemamacc-library-v1';

export const OFFLINE_JSON_FILES = [
  './library/glossary.json',
  './library/references.json',
  './library/summaries.json',
  './library/sector-guides.json',
  './library/chart-encyclopedia.json',
  './library/cheat-sheets.json',
  './library/excel-formulas.json',
  './library/role-blueprints.json',
  './library/drills.json',
  './library/field-cases.json',
  './library/interview.json',
  './library/study-plans.json',
  './library/workspaces.json',
  './library/standards.json',
  './library/principles.json',
  './library/exercises.json',
  './library/standards-radar.json',
  './library/ai-guide.json',
  './library/data-analysis.json',
  './library/ai-prompts.json',
  './library/cv-phrases.json',
  './library/jobs-samples.json',
  './data/data-lab-samples.json',
  './content/audit-hunt-01.json',
  './content/closing-checklists.json',
  './content/feasibility-01.json',
  './content/forensic-controls.json',
  './content/project-concrete-01.json',
  './content/project-construction-01.json',
  './content/project-customs-01.json',
  './content/project-healthcare-01.json',
  './content/project-hotel-01.json',
  './content/project-manufacturing-01.json',
  './content/project-merchandising-01.json',
  './content/project-restaurant-01.json',
  './content/project-service-01.json','./content/project-ecommerce-01.json','./content/project-realestate-01.json','./content/project-agriculture-01.json',
  './content/trade-banking.json'
] as const;

export interface LibraryDownloadProgress {
  completed: number;
  total: number;
  path: string;
}

export interface LibraryCacheStorage {
  open(name: string): Promise<Pick<Cache, 'put'>>;
}

export type LibraryPackageInstaller = (
  pkgMeta: CatalogPackageItem,
  fetcher: typeof fetch
) => Promise<{ ok: true } | { ok: false; error: string }>;

export async function downloadLibraryForOffline(
  baseUrl: string,
  fetcher: typeof fetch = globalThis.fetch,
  cacheStorage?: LibraryCacheStorage,
  onProgress: (progress: LibraryDownloadProgress) => void = () => undefined,
  installPackage: LibraryPackageInstaller = installPackageAtomically
): Promise<void> {
  const storage = cacheStorage ?? (typeof caches === 'undefined' ? undefined : caches);
  if (!storage) {
    throw new Error('Offline content storage is unavailable in this browser.');
  }
  const resolvedFetcher: typeof fetch = (input, init) => {
    const path = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    return fetcher(new URL(path, baseUrl), init);
  };
  const catalog = await fetchPackageCatalog(resolvedFetcher);
  const total = OFFLINE_JSON_FILES.length + catalog.packages.length;
  const cache = await storage.open(LIBRARY_CACHE_NAME);
  let completed = 0;
  for (const path of OFFLINE_JSON_FILES) {
    const url = new URL(path, baseUrl).toString();
    const response = await fetcher(url);
    if (!response.ok) {
      throw new Error(`Could not download ${path} (HTTP ${response.status}).`);
    }
    try {
      await response.clone().json();
    } catch {
      throw new Error(`Downloaded library file is not valid JSON: ${path}`);
    }
    await cache.put(url, response);
    completed += 1;
    onProgress({ completed, total, path });
  }
  for (const pkgMeta of catalog.packages) {
    const result = await installPackage(pkgMeta, resolvedFetcher);
    if (!result.ok) {
      throw new Error(`Could not cache project ${pkgMeta.id}: ${result.error}`);
    }
    completed += 1;
    onProgress({ completed, total, path: pkgMeta.path });
  }
}

