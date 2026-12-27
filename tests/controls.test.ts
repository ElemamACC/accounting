import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  assessSegregationOfDuties,
  evaluateThreeWayMatch
} from '../src/domain/controls.js';

const controls = JSON.parse(
  readFileSync(resolve(process.cwd(), 'public/content/forensic-controls.json'), 'utf8')
) as {
  procureToPay: { ar: string[]; en: string[] };
  cashCycle: { ar: string[]; en: string[] };
  ias8: { ar: string; en: string };
  ias10: { ar: string; en: string };
};

describe('internal controls and governance', () => {
  it('detects incompatible roles and three-way match exceptions', () => {
    expect(
      assessSegregationOfDuties({
        initiator: 'one',
        approver: 'two',
        payer: 'three',
        reconciler: 'one'
      })
    ).toEqual({
      independent: false,
      conflictingRolePairs: [['initiator', 'reconciler']]
    });
    expect(
      evaluateThreeWayMatch({
        purchaseOrderQuantity: 10,
        receivedQuantity: 10,
        invoiceQuantity: 9,
        purchaseOrderUnitPriceMinor: 5_000,
        invoiceUnitPriceMinor: 5_500
      })
    ).toEqual({
      matched: false,
      exceptions: ['quantity', 'unit_price']
    });
  });

  it('provides bilingual procurement/cash controls and IAS 8/10 guidance', () => {
    expect(controls.procureToPay.ar.length).toBeGreaterThanOrEqual(4);
    expect(controls.procureToPay.en.length).toBe(controls.procureToPay.ar.length);
    expect(controls.cashCycle.en.length).toBe(controls.cashCycle.ar.length);
    expect(controls.ias8.ar).toContain('أثر رجعي');
    expect(controls.ias8.en).toContain('retrospectively');
    expect(controls.ias10.ar).toContain('الحدث غير المعدل');
    expect(controls.ias10.en).toContain('non-adjusting');
  });
});
