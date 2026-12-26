import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { isSectorCasePackage } from '../src/domain/sectorCases.js';

const sectors = ['construction', 'restaurant', 'hotel', 'healthcare'] as const;

describe('sector case packages', () => {
  it('validates three bilingual, balanced cases for each new sector', () => {
    for (const sector of sectors) {
      const path = resolve(process.cwd(), `public/content/project-${sector}-01.json`);
      const raw: unknown = JSON.parse(readFileSync(path, 'utf8'));

      expect(isSectorCasePackage(raw)).toBe(true);
      if (!isSectorCasePackage(raw)) continue;
      expect(raw.sector).toBe(sector);
      expect(raw.cases).toHaveLength(3);
    }
  });

  it('rejects unbalanced entries and duplicate case identifiers', () => {
    const raw: unknown = JSON.parse(
      readFileSync(resolve(process.cwd(), 'public/content/project-construction-01.json'), 'utf8')
    );
    if (!isSectorCasePackage(raw)) throw new Error('Expected valid construction cases');

    const unbalanced = structuredClone(raw);
    const firstLine = unbalanced.cases[0]?.journalEntries[0]?.[0];
    if (!firstLine) throw new Error('Expected a first journal line');
    firstLine.amount += 1;
    expect(isSectorCasePackage(unbalanced)).toBe(false);

    const duplicate = structuredClone(raw);
    const firstCase = duplicate.cases[0];
    const secondCase = duplicate.cases[1];
    if (!firstCase || !secondCase) throw new Error('Expected at least two cases');
    secondCase.id = firstCase.id;
    expect(isSectorCasePackage(duplicate)).toBe(false);
  });
});
