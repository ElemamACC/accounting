import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

function readLibrary<T>(name: string): T {
  return JSON.parse(
    readFileSync(resolve(process.cwd(), `public/library/${name}.json`), 'utf8')
  ) as T;
}

describe('reference library content', () => {
  it('contains at least 300 unique bilingual glossary entries with phonetic Arabic', () => {
    const glossary = readLibrary<{
      terms: {
        term: { ar: string; en: string };
        specialty: string;
        phoneticAr: string;
      }[];
    }>('glossary');
    expect(glossary.terms.length).toBeGreaterThanOrEqual(300);
    expect(new Set(glossary.terms.map((term) => term.term.en.toLocaleLowerCase())).size)
      .toBe(glossary.terms.length);
    for (const term of glossary.terms) {
      expect(term.term.ar).toBeTruthy();
      expect(term.term.en).toBeTruthy();
      expect(term.specialty).toBeTruthy();
      expect(term.phoneticAr).toBeTruthy();
    }
  });

  it('provides original IFRS 18/15/16/9 summaries and official references with verification status', () => {
    const summaries = readLibrary<{
      summaries: { standard: string; summary: { ar: string; en: string }; effectiveFrom: string }[];
    }>('summaries');
    expect(summaries.summaries.map((summary) => summary.standard)).toEqual([
      'IFRS 18',
      'IFRS 15',
      'IFRS 16',
      'IFRS 9'
    ]);
    expect(summaries.summaries[0]?.effectiveFrom).toBe('2027-01-01');
    const references = readLibrary<{
      references: { url: string; checkedAt: string; status: string }[];
    }>('references');
    expect(references.references.length).toBeGreaterThanOrEqual(7);
    for (const reference of references.references) {
      expect(reference.url).toMatch(/^https:\/\//);
      expect(reference.checkedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(reference.status).toBe('not-live-verified-dns-unavailable');
    }
  });

  it('covers accounting departments, all seven activities and required account groups', () => {
    const guides = readLibrary<{
      departments: { title: { ar: string; en: string } }[];
      sectors: { id: string; title: { ar: string; en: string }; principles: { ar: string; en: string }; entries: { ar: string; en: string }; kpis: { ar: string[]; en: string[] } }[];
    }>('sector-guides');
    expect(guides.sectors).toHaveLength(9);
    for (const guide of guides.sectors) {
      expect(guide.title.ar).toBeTruthy();
      expect(guide.title.en).toBeTruthy();
      expect(guide.principles.ar).toBeTruthy();
      expect(guide.entries.en).toBeTruthy();
      expect(guide.kpis.ar.length).toBeGreaterThan(0);
    }
    expect(guides.departments.length).toBeGreaterThanOrEqual(5);
    const chart = readLibrary<{ categories: { id: string }[] }>('chart-encyclopedia');
    expect(chart.categories.map((category) => category.id)).toEqual([
      'assets',
      'liabilities',
      'equity',
      'revenue',
      'cost-of-sales',
      'selling-marketing',
      'general-admin'
    ]);
  });
});
