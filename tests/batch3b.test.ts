import { describe, expect, it } from 'vitest';
import {
  ERP_FLOW_EXAMPLES,
  ERP_REGIONAL_VAT_NOTE,
  ERP_SYSTEM_SOURCES,
  ERP_TERMINOLOGY_MATRIX,
  VAT_RATE_RULES,
  ZAKAT_DISCLAIMER_NOTE,
  ZAKAT_SOURCE_META,
  calculateNetVatPayable,
  calculateVat,
  calculateZakat,
  verifyAllErpFlowsBalanced
} from '../src/domain/erpTaxZakat.js';

describe('Batch 3B: Cloud ERP Flows, Terminology Matrix, VAT & Zakat', () => {
  it('verifies all 6 cloud ERP workflows produce balanced back-end journal entries', () => {
    expect(ERP_FLOW_EXAMPLES).toHaveLength(6);
    expect(verifyAllErpFlowsBalanced()).toBe(true);
  });

  it('compares terminology across all 6 cloud ERPs with official documentation sources and verification dates', () => {
    expect(ERP_TERMINOLOGY_MATRIX.length).toBeGreaterThanOrEqual(6);
    expect(ERP_SYSTEM_SOURCES).toHaveLength(6);
    for (const src of ERP_SYSTEM_SOURCES) {
      expect(src.sourceTitle.ar.length).toBeGreaterThan(0);
      expect(src.sourceTitle.en.length).toBeGreaterThan(0);
      expect(src.verifiedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it('validates VAT rates metadata (country, source, effectiveDate, verifiedAt) and hypothetical training tag', () => {
    expect(ERP_REGIONAL_VAT_NOTE.ar).toContain('ليبيا');
    expect(ERP_REGIONAL_VAT_NOTE.en).toContain('Libya');
    expect(VAT_RATE_RULES.length).toBeGreaterThanOrEqual(4);

    for (const rule of VAT_RATE_RULES) {
      expect(rule.country.ar.length).toBeGreaterThan(0);
      expect(rule.source.en.length).toBeGreaterThan(0);
      expect(rule.effectiveDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(rule.verifiedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }

    const hypothetical = VAT_RATE_RULES.find((r) => r.isHypotheticalTraining);
    expect(hypothetical).toBeDefined();
    expect(hypothetical?.country.ar).toContain('افتراضية للتدريب');
  });

  it('calculates exclusive/inclusive VAT and net VAT payable/refundable accurately in integer minor units', () => {
    // 1000.000 exclusive @ 15% => 150.000 VAT, 1150.000 gross
    const excl = calculateVat(1000000, 15, 'exclusive');
    expect(excl.netAmountMinor).toBe(1000000);
    expect(excl.vatAmountMinor).toBe(150000);
    expect(excl.grossAmountMinor).toBe(1150000);

    // 1150.000 inclusive @ 15% => 1000.000 net, 150.000 VAT
    const incl = calculateVat(1150000, 15, 'inclusive');
    expect(incl.netAmountMinor).toBe(1000000);
    expect(incl.vatAmountMinor).toBe(150000);
    expect(incl.grossAmountMinor).toBe(1150000);

    // Output 1500.000 - Input 900.000 = 600.000 payable
    const netPay = calculateNetVatPayable(1500000, 900000);
    expect(netPay.netPayableMinor).toBe(600000);
    expect(netPay.isRefundOrCredit).toBe(false);

    // Output 500.000 - Input 800.000 = -300.000 credit/refundable
    const netCredit = calculateNetVatPayable(500000, 800000);
    expect(netCredit.netPayableMinor).toBe(-300000);
    expect(netCredit.isRefundOrCredit).toBe(true);
  });

  it('calculates Zakat at 2.5% when meeting Nisab and includes Shariah non-fatwa disclaimer', () => {
    expect(ZAKAT_DISCLAIMER_NOTE.ar).toContain('ليس فتوى');
    expect(ZAKAT_DISCLAIMER_NOTE.en).toContain('not a religious fatwa');
    expect(ZAKAT_SOURCE_META.ratePercent).toBe(2.5);
    expect(ZAKAT_SOURCE_META.hijriRatePercent).toBe(2.5);
    expect(ZAKAT_SOURCE_META.gregorianRatePercent).toBe(2.577);
    expect(ZAKAT_SOURCE_META.source.en).toContain('FAS 39');
    expect(ZAKAT_SOURCE_META.verifiedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);

    // Assets 120,000 - Liab 20,000 = Base 100,000 >= Nisab 15,000 => Zakat 2,500
    const dueRes = calculateZakat(120000000, 20000000, 15000000);
    expect(dueRes.meetsNisab).toBe(true);
    expect(dueRes.zakatBaseMinor).toBe(100000000);
    expect(dueRes.zakatDueMinor).toBe(2500000);

    // Base 10,000 < Nisab 15,000 => Zakat 0
    const exemptRes = calculateZakat(30000000, 20000000, 15000000);
    expect(exemptRes.meetsNisab).toBe(false);
    expect(exemptRes.zakatDueMinor).toBe(0);
  });
});
