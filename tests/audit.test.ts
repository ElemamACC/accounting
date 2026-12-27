import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  classifyAccountingChange,
  classifySubsequentEvent,
  scoreAuditHunt
} from '../src/domain/auditHunt.js';

const hunt = JSON.parse(
  readFileSync(resolve(process.cwd(), 'public/content/audit-hunt-01.json'), 'utf8')
) as {
  trialBalance: { debitMinor: number; creditMinor: number }[];
  findings: { id: string; severity: 'high' | 'medium' | 'low'; description: string }[];
};

describe('audit hunt and accounting change treatment', () => {
  it('plants five findings in a balanced trial balance and grades follow-up candidates', () => {
    const totalDebits = hunt.trialBalance.reduce((sum, row) => sum + row.debitMinor, 0);
    const totalCredits = hunt.trialBalance.reduce((sum, row) => sum + row.creditMinor, 0);
    expect(hunt.findings).toHaveLength(5);
    expect(totalDebits).toBe(totalCredits);
    expect(
      scoreAuditHunt(['rejected-claim', 'made-up'], hunt.findings)
    ).toEqual({
      found: ['rejected-claim'],
      missed: [
        'inventory-count',
        'capitalized-maintenance',
        'missing-grni',
        'late-journal'
      ],
      falsePositives: ['made-up'],
      scorePercent: 20,
      requiresFollowUp: true
    });
  });

  it('distinguishes retrospective errors, prospective estimates and subsequent events', () => {
    expect(classifyAccountingChange('prior_period_error')).toBe('retrospective');
    expect(classifyAccountingChange('change_in_estimate')).toBe('prospective');
    expect(classifySubsequentEvent(true)).toBe('adjusting');
    expect(classifySubsequentEvent(false)).toBe('non_adjusting');
  });
});
