import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  downloadLibraryForOffline,
  LIBRARY_CACHE_NAME,
  OFFLINE_JSON_FILES
} from '../src/storage/libraryStore.js';

const catalog = {
  schemaVersion: 1,
  app: 'accounting-trainer-pwa',
  generatedAt: '2027-01-01T00:00:00.000Z',
  packages: [
    {
      id: 'service-01',
      version: '2.0.0',
      type: 'service',
      path: './content/project-service-01.json',
      sizeBytes: 2,
      sha256: 'a'.repeat(64),
      title: { ar: 'خدمي', en: 'Service' },
      description: { ar: 'تدريب', en: 'Practice' }
    }
  ]
};

describe('offline library download', () => {
  it('caches all valid library JSON and catalog projects with per-file progress', async () => {
    const put = vi.fn(async (_request: RequestInfo | URL, _response: Response) => undefined);
    const open = vi.fn(async () => ({ put }));
    const cacheStorage = { open };
    const fetcher = vi.fn(async (input: RequestInfo | URL) =>
      String(input).includes('/catalog.json')
        ? new Response(JSON.stringify(catalog), { status: 200 })
        : new Response('{}', { status: 200 })
    );
    const installer = vi.fn(async () => ({ ok: true as const }));
    const progress: number[] = [];

    await downloadLibraryForOffline(
      'https://example.test/app/',
      fetcher,
      cacheStorage,
      (state) => progress.push(state.completed),
      installer
    );

    expect(open).toHaveBeenCalledWith(LIBRARY_CACHE_NAME);
    expect(fetcher).toHaveBeenCalledTimes(OFFLINE_JSON_FILES.length + 1);
    expect(put).toHaveBeenCalledTimes(OFFLINE_JSON_FILES.length);
    expect(installer).toHaveBeenCalledTimes(catalog.packages.length);
    expect(progress).toEqual(Array.from({ length: OFFLINE_JSON_FILES.length + 1 }, (_, index) => index + 1));
  });

  it('surfaces an HTTP failure and does not report uncompleted files as cached', async () => {
    const put = vi.fn(async (_request: RequestInfo | URL, _response: Response) => undefined);
    const cacheStorage = { open: vi.fn(async () => ({ put })) };
    const fetcher = vi.fn(async (input: RequestInfo | URL) => {
      if (String(input).includes('/catalog.json')) {
        return new Response(JSON.stringify(catalog), { status: 200 });
      }
      if (String(input).endsWith('/library/glossary.json')) {
        return new Response('{}', { status: 200 });
      }
      return new Response('', { status: 503 });
    });
    const progress: number[] = [];

    await expect(
      downloadLibraryForOffline(
        'https://example.test/app/',
        fetcher,
        cacheStorage,
        (state) => progress.push(state.completed),
        vi.fn(async () => ({ ok: true as const }))
      )
    ).rejects.toThrow('HTTP 503');
    expect(put).toHaveBeenCalledTimes(1);
    expect(progress).toEqual([1]);
  });
});

describe('B14-B learning resources', () => {
  it('includes bilingual quick sheets for all roles and standards, plus Excel references and balanced CSV practice', () => {
    const cheats = JSON.parse(
      readFileSync(resolve(process.cwd(), 'public/library/cheat-sheets.json'), 'utf8')
    ) as { sheets: { kind: string; title: { ar: string; en: string }; sections: { items: { ar: string[]; en: string[] } }[] }[] };
    expect(cheats.sheets.filter((sheet) => sheet.kind === 'role')).toHaveLength(8);
    expect(cheats.sheets.filter((sheet) => sheet.kind === 'topic')).toHaveLength(7);
    for (const sheet of cheats.sheets) {
      expect(sheet.title.ar).toBeTruthy();
      expect(sheet.title.en).toBeTruthy();
      for (const section of sheet.sections) {
        expect(section.items.ar.length).toBeGreaterThan(0);
        expect(section.items.en.length).toBeGreaterThan(0);
      }
    }

    const excel = JSON.parse(
      readFileSync(resolve(process.cwd(), 'public/library/excel-formulas.json'), 'utf8')
    ) as {
      formulas: { id: string; formula: string; purpose: { ar: string; en: string } }[];
      practiceCsv: { columns: string[]; rows: string[][] };
    };
    expect(excel.formulas.map((formula) => formula.id)).toEqual(
      expect.arrayContaining(['sumifs', 'xlookup', 'pivot', 'if', 'npv', 'irr', 'pmt', 'aging', 'three-statements'])
    );
    for (const formula of excel.formulas) {
      expect(formula.formula).toBeTruthy();
      expect(formula.purpose.ar).toBeTruthy();
      expect(formula.purpose.en).toBeTruthy();
    }
    const journalTotals = new Map<string, { debit: number; credit: number }>();
    for (const row of excel.practiceCsv.rows) {
      const journal = row[1];
      if (!journal) throw new Error('Practice CSV row has no journal identifier.');
      const totals = journalTotals.get(journal) ?? { debit: 0, credit: 0 };
      totals.debit += Number(row[3]);
      totals.credit += Number(row[4]);
      journalTotals.set(journal, totals);
    }
    expect(excel.practiceCsv.columns).toContain('Debit');
    expect(excel.practiceCsv.columns).toContain('Credit');
    for (const totals of journalTotals.values()) expect(totals.debit).toBe(totals.credit);
  });
});
