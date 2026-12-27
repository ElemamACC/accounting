import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

function readLibrary<T>(name: string): T {
  return JSON.parse(readFileSync(new URL(`../public/library/${name}.json`, import.meta.url), 'utf8')) as T;
}

describe('academy content acceptance', () => {
  it('ships bilingual standards, principles, and solved exercises at contract minimums', () => {
    const standards = readLibrary<{ standards: { id: string; standard: string; sourceUrl: string; fourParts: Record<string, { ar: string; en: string }> }[] }>('standards');
    const principles = readLibrary<{ principles: { id: string; title: { ar: string; en: string } }[] }>('principles');
    const exercises = readLibrary<{ exercises: { id: string; prompt: { ar: string; en: string }; solution: { ar: string; en: string } }[] }>('exercises');
    const radar = readLibrary<{ updates: { id: string; sourceUrl: string; effectiveDate: string }[] }>('standards-radar');
    const aiGuide = readLibrary<{ platforms: unknown[] }>('ai-guide');
    const aiPrompts = readLibrary<{ prompts: { id: string; text: { ar: string; en: string } }[] }>('ai-prompts');
    const dataAnalysis = readLibrary<{ totalHours: number; units: { hours: number }[] }>('data-analysis');
    expect(standards.standards.length).toBeGreaterThanOrEqual(15);
    expect(new Set(standards.standards.map((item) => item.id)).size).toBe(standards.standards.length);
    expect(standards.standards.every((item) =>
      item.sourceUrl.startsWith('https://www.ifrs.org/') &&
      Object.values(item.fourParts).every((part) => part.ar.length > 0 && part.en.length > 0)
    )).toBe(true);
    expect(principles.principles.length).toBeGreaterThanOrEqual(10);
    expect(exercises.exercises.length).toBeGreaterThanOrEqual(25);
    expect(exercises.exercises.every((item) => item.solution.ar.length > 0 && item.solution.en.length > 0)).toBe(true);
    expect(radar.updates.some((item) => item.id === 'ifrs-18' && item.effectiveDate === '2027-01-01')).toBe(true);
    expect(aiGuide.platforms).toHaveLength(5);
    expect(aiPrompts.prompts.length).toBeGreaterThanOrEqual(20);
    expect(new Set(aiPrompts.prompts.map((prompt) => prompt.id)).size).toBe(aiPrompts.prompts.length);
    expect(aiPrompts.prompts.every((prompt) => prompt.text.ar.length > 0 && prompt.text.en.length > 0)).toBe(true);
    expect(dataAnalysis.units).toHaveLength(4);
    expect(dataAnalysis.units.reduce((sum, unit) => sum + unit.hours, 0)).toBe(12);
  });
});
