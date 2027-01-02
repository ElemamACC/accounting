import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  calculateReadiness,
  getFirstCompletedExamScores
} from '../src/domain/readiness.js';

const completed = (projectId: string, score: number, completedAt: string) => ({
  projectId,
  projectVersion: '2.0.0',
  status: 'completed' as const,
  mode: 'exam' as const,
  finalScore: score,
  completedAt
});
const roleBlueprints = JSON.parse(
  readFileSync(resolve(process.cwd(), 'public/library/role-blueprints.json'), 'utf8')
) as {
  roles: {
    name: { ar: string; en: string };
    daily: { ar: string; en: string };
    weekly: { ar: string; en: string };
    monthly: { ar: string; en: string };
    yearly: { ar: string; en: string };
    kpis: { ar: string[]; en: string[] };
  }[];
};

describe('readiness and first completed exam scoring', () => {
  it('uses the first completed exam for each project and ignores practice and v1 attempts', () => {
    const scores = getFirstCompletedExamScores([
      completed('service-01', 91, '2026-03-02T00:00:00Z'),
      completed('service-01', 99, '2026-03-03T00:00:00Z'),
      { ...completed('merchandising-01', 100, '2026-03-01T00:00:00Z'), mode: 'practice' as const },
      { ...completed('manufacturing-01', 100, '2026-03-01T00:00:00Z'), projectVersion: '1.0.0' }
    ]);
    expect(scores).toHaveLength(1);
    expect(scores[0]?.score).toBe(91);
  });

  it('unlocks readiness consecutively and requires all top-level evidence', () => {
    const firstExamScores = [
      'service-01',
      'merchandising-01',
      'manufacturing-01',
      'construction-01',
      'restaurant-01',
      'hotel-01',
      'healthcare-01',
      'customs-01',
      'concrete-01','ecommerce-01','realestate-01','agriculture-01'
    ].map((projectId) => ({
      projectId,
      projectVersion: '2.0.0',
      score: 90,
      completedAt: '2026-03-01T00:00:00Z'
    }));
    const evidence = {
      firstExamScores,
      completedSkillIds: [
        'document-review',
        'archive',
        'perpetual-inventory',
        'bank-reconciliation',
        'erp',
        'tax',
        'zakat',
        'payroll'
      ],
      auditChallengePassed: true,
      liquidityDecisionsPassed: true
    };
    expect(calculateReadiness(evidence).highestLevel).toBe(5);
    expect(
      calculateReadiness({
        ...evidence,
        liquidityDecisionsPassed: false
      }).highestLevel
    ).toBe(4);
  });

  it('provides eight bilingual role blueprints with recurring duties and KPIs', () => {
    expect(roleBlueprints.roles).toHaveLength(8);
    for (const role of roleBlueprints.roles) {
      expect(role.name.ar).toBeTruthy();
      expect(role.name.en).toBeTruthy();
      expect(role.daily.ar).toBeTruthy();
      expect(role.weekly.en).toBeTruthy();
      expect(role.monthly.ar).toBeTruthy();
      expect(role.yearly.en).toBeTruthy();
      expect(role.kpis.ar.length).toBeGreaterThan(0);
      expect(role.kpis.en.length).toBe(role.kpis.ar.length);
    }
  });
});