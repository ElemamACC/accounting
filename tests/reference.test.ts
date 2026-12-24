import { describe, expect, it } from 'vitest';
import {
  ACCOUNTING_RULES,
  CHART_DISCLAIMER,
  EDUCATIONAL_CHART,
  GLOSSARY_TERMS,
  STATEMENT_GUIDES
} from '../src/domain/referenceData.js';
import { createSpeechController } from '../src/ui/speech.js';

describe('Batch 1C: Accounting Reference, Chart & Bilingual Glossary', () => {
  it('includes 5 core accounting rules with examples, questions, sources, and review dates', () => {
    expect(ACCOUNTING_RULES).toHaveLength(5);
    for (const rule of ACCOUNTING_RULES) {
      expect(rule.title.ar.length).toBeGreaterThan(0);
      expect(rule.title.en.length).toBeGreaterThan(0);
      expect(rule.example.ar.length).toBeGreaterThan(0);
      expect(rule.question.ar.length).toBeGreaterThan(0);
      expect(rule.source.en.length).toBeGreaterThan(0);
      expect(rule.reviewedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it('provides an educational chart of accounts across all 5 groups with IFRS disclaimer', () => {
    expect(CHART_DISCLAIMER.ar).toContain('IFRS');
    expect(CHART_DISCLAIMER.en).toContain('IFRS');
    const groups = new Set(EDUCATIONAL_CHART.map((a) => a.group));
    expect(groups.has('asset')).toBe(true);
    expect(groups.has('liability')).toBe(true);
    expect(groups.has('equity')).toBe(true);
    expect(groups.has('revenue')).toBe(true);
    expect(groups.has('expense')).toBe(true);
  });

  it('contains at least 60 bilingual glossary terms with persistent Arabic phonetic pronunciation', () => {
    expect(GLOSSARY_TERMS.length).toBeGreaterThanOrEqual(60);
    for (const term of GLOSSARY_TERMS) {
      expect(term.ar.length).toBeGreaterThan(0);
      expect(term.en.length).toBeGreaterThan(0);
      expect(term.display.length).toBeGreaterThan(0);
      expect(term.speech.length).toBeGreaterThan(0);
      expect(term.phoneticAr.length).toBeGreaterThan(0);
    }
  });

  it('includes explanations and optional audio paths for all 3 financial statements', () => {
    expect(STATEMENT_GUIDES).toHaveLength(3);
    for (const guide of STATEMENT_GUIDES) {
      expect(guide.audioPath.endsWith('.mp3')).toBe(true);
      expect(guide.reviewedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it('handles speech synthesis safely when browser voices are unavailable', () => {
    const controller = createSpeechController();
    expect(controller.isSupported()).toBe(false);
    expect(() => controller.speakEnglish('Debit')).not.toThrow();
  });
});
