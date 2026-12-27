import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { isSectorCasePackage } from '../src/domain/sectorCases.js';
import { validateProjectPackage } from '../src/domain/projectValidation.js';

const sectors = [
  'construction',
  'restaurant',
  'hotel',
  'healthcare',
  'customs',
  'concrete'
] as const;

describe('sector case packages', () => {
  it('uses the project schema only for the three core training packages', () => {
    for (const project of ['service-01', 'merchandising-01', 'manufacturing-01']) {
      const raw: unknown = JSON.parse(
        readFileSync(resolve(process.cwd(), `public/content/project-${project}.json`), 'utf8')
      );
      expect(validateProjectPackage(raw).ok).toBe(true);
    }

    for (const sector of sectors) {
      const raw: unknown = JSON.parse(
        readFileSync(resolve(process.cwd(), `public/content/project-${sector}-01.json`), 'utf8')
      );
      expect(validateProjectPackage(raw).ok).toBe(false);
      expect(isSectorCasePackage(raw)).toBe(true);
    }
  });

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
      readFileSync(resolve(process.cwd(), 'public/content/project-customs-01.json'), 'utf8')
    );
    if (!isSectorCasePackage(raw)) throw new Error('Expected valid customs cases');

    const unbalanced = structuredClone(raw);
    const firstLine = unbalanced.cases[0]?.journalEntries?.[0]?.[0];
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
