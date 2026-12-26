export const LIBRARY_CACHE_NAME = 'elemamacc-library-v1';

export const LIBRARY_CONTENT_FILES = [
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
  './library/study-plans.json'
] as const;

export interface LibraryDownloadProgress {
  completed: number;
  total: number;
  path: string;
}

export interface LibraryCacheStorage {
  open(name: string): Promise<Pick<Cache, 'put'>>;
}

export async function downloadLibraryForOffline(
  baseUrl: string,
  fetcher: typeof fetch = globalThis.fetch,
  cacheStorage?: LibraryCacheStorage,
  onProgress: (progress: LibraryDownloadProgress) => void = () => undefined
): Promise<void> {
  const storage = cacheStorage ?? (typeof caches === 'undefined' ? undefined : caches);
  if (!storage) {
    throw new Error('Offline content storage is unavailable in this browser.');
  }
  const cache = await storage.open(LIBRARY_CACHE_NAME);
  let completed = 0;
  for (const path of LIBRARY_CONTENT_FILES) {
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
    onProgress({ completed, total: LIBRARY_CONTENT_FILES.length, path });
  }
}
