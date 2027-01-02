import { mulDivHalfAway, sumMinor } from './money.js';
import type { JournalLine, LocalizedText } from './types.js';
import { isBalanced } from './engine.js';

export type ErpFlowId =
  | 'sales_invoice'
  | 'customer_receipt'
  | 'supplier_bill'
  | 'vendor_payment'
  | 'sales_credit_note'
  | 'bank_reconciliation';

export interface ErpFlowExample {
  id: ErpFlowId;
  title: LocalizedText;
  triggerAction: LocalizedText;
  explanation: LocalizedText;
  currencyCode: string;
  minorUnit: number;
  journalLines: JournalLine[];
  accountLabels: Record<string, LocalizedText>;
}

export interface ErpSystemComparisonRow {
  concept: LocalizedText;
  odoo: string;
  quickbooks: string;
  zohoBooks: string;
  xero: string;
  qoyod: string;
  daftra: string;
}

export interface ErpSystemSource {
  systemName: string;
  sourceTitle: LocalizedText;
  verifiedAt: string;
}

export interface VatRateRule {
  id: 'sa_15' | 'ae_5' | 'eg_14' | 'training_10';
  country: LocalizedText;
  ratePercent: number;
  isHypotheticalTraining: boolean;
  effectiveDate: string;
  verifiedAt: string;
  source: LocalizedText;
}

export interface VatCalculationResult {
  netAmountMinor: number;
  vatAmountMinor: number;
  grossAmountMinor: number;
  ratePercent: number;
  mode: 'exclusive' | 'inclusive';
}

export interface ZakatCalculationResult {
  zakatableAssetsMinor: number;
  deductibleLiabilitiesMinor: number;
  zakatBaseMinor: number;
  zakatDueMinor: number;
  ratePercent: number;
  meetsNisab: boolean;
}

export const ERP_REGIONAL_VAT_NOTE: LocalizedText = {
  ar: 'تنويه إقليمي: لا تطبق جميع الدول ضريبة القيمة المضافة (فمثلاً ليبيا لا تطبق ضريبة قيمة مضافة عامة حتى تاريخ التحقق 2026-12-24). النسب المعروضة أدناه موثقة للدول المطبقة لها، مع توفر نسبة افتراضية للتدريب.',
  en: 'Regional Note: Not all countries apply VAT (e.g., Libya does not apply a general VAT as of verification date 2026-12-24). Rates below are verified for adopting jurisdictions, alongside a hypothetical training rate.'
};

export const ZAKAT_DISCLAIMER_NOTE: LocalizedText = {
  ar: 'تنويه شرعي ومحاسبي: تختلف طرق احتساب وعاء الزكاة باختلاف المذاهب والهيئات والأنظمة. هذا تمرين تدريبي وفق AAOIFI FAS 39 وليس فتوى. النسبة الإرشادية 2.5% للسنة الهجرية، وتقارب 2.577% عند احتساب سنة ميلادية.',
  en: 'Shariah & Accounting Notice: Zakat-base methods vary by jurisprudential school, board, and jurisdiction. This is an educational example under AAOIFI FAS 39 and is not a religious fatwa. The indicative rate is 2.5% for a Hijri year and approximately 2.577% when annualized over a Gregorian year.'
};

export const ZAKAT_SOURCE_META = {
  ratePercent: 2.5,
  hijriRatePercent: 2.5,
  gregorianRatePercent: 2.577,
  source: {
    ar: 'معيار المحاسبة المالية رقم (39) الصادر عن هيئة المحاسبة والمراجعة للمؤسسات المالية الإسلامية (AAOIFI FAS 39) واللائحة التنفيذية لجباية الزكاة (ZATCA)',
    en: 'AAOIFI Financial Accounting Standard No. 39 (FAS 39) & ZATCA Zakat Implementing Regulations'
  },
  verifiedAt: '2026-12-24'
};

export const ERP_SYSTEM_SOURCES: ErpSystemSource[] = [
  {
    systemName: 'Odoo',
    sourceTitle: {
      ar: 'وثائق المحاسبة الرسمية (Odoo Accounting Official Documentation)',
      en: 'Odoo Accounting Official Documentation'
    },
    verifiedAt: '2026-12-24'
  },
  {
    systemName: 'QuickBooks',
    sourceTitle: {
      ar: 'مركز مساعدة Intuit QuickBooks Docs',
      en: 'Intuit QuickBooks Official Help Documentation'
    },
    verifiedAt: '2026-12-24'
  },
  {
    systemName: 'Zoho Books',
    sourceTitle: {
      ar: 'وثائق Zoho Books Help Documentation',
      en: 'Zoho Books Official Help Documentation'
    },
    verifiedAt: '2026-12-24'
  },
  {
    systemName: 'Xero',
    sourceTitle: {
      ar: 'مركز مساعدة Xero Central Documentation',
      en: 'Xero Central Official Documentation'
    },
    verifiedAt: '2026-12-24'
  },
  {
    systemName: 'قيود (Qoyod)',
    sourceTitle: {
      ar: 'قاعدة معرفة منصة قيود المحاسبية',
      en: 'Qoyod Accounting Knowledge Base'
    },
    verifiedAt: '2026-12-24'
  },
  {
    systemName: 'دفترة (Daftra)',
    sourceTitle: {
      ar: 'دليل مستخدم نظام دفترة السحابي',
      en: 'Daftra Cloud ERP User Guide'
    },
    verifiedAt: '2026-12-24'
  }
];

export const ERP_TERMINOLOGY_MATRIX: ErpSystemComparisonRow[] = [
  {
    concept: { ar: 'فاتورة بيع للعميل', en: 'Customer Sales Invoice' },
    odoo: 'Customer Invoice',
    quickbooks: 'Invoice',
    zohoBooks: 'Invoice',
    xero: 'Sales Invoice',
    qoyod: 'فاتورة مبيعات',
    daftra: 'فاتورة مبيعات'
  },
  {
    concept: { ar: 'تحصيل دفعة من عميل', en: 'Customer Payment Receipt' },
    odoo: 'Register Payment (Inbound)',
    quickbooks: 'Receive Payment',
    zohoBooks: 'Payment Received',
    xero: 'Receive Money / Batch Payment',
    qoyod: 'سند قبض عميل',
    daftra: 'إيصال استلام نقدية'
  },
  {
    concept: { ar: 'فاتورة شراء من مورد', en: 'Supplier Purchase Bill' },
    odoo: 'Vendor Bill',
    quickbooks: 'Bill',
    zohoBooks: 'Bill',
    xero: 'Bill',
    qoyod: 'فاتورة مشتريات',
    daftra: 'فاتورة شراء'
  },
  {
    concept: { ar: 'سداد دفعة لمورد', en: 'Supplier Payment' },
    odoo: 'Register Payment (Outbound)',
    quickbooks: 'Pay Bills',
    zohoBooks: 'Payments Made',
    xero: 'Make Payment',
    qoyod: 'سند صرف مورد',
    daftra: 'سند صرف'
  },
  {
    concept: { ar: 'إشعار دائن (مردودات مبيعات)', en: 'Sales Credit Note' },
    odoo: 'Credit Note',
    quickbooks: 'Credit Memo',
    zohoBooks: 'Credit Note',
    xero: 'Credit Note',
    qoyod: 'إشعار دائن',
    daftra: 'إشعار دائن'
  },
  {
    concept: { ar: 'التسوية البنكية', en: 'Bank Reconciliation' },
    odoo: 'Bank Reconciliation',
    quickbooks: 'Reconcile',
    zohoBooks: 'Bank Reconciliation',
    xero: 'Bank Reconciliation',
    qoyod: 'التسوية البنكية',
    daftra: 'تسوية الحساب البنكي'
  },
  {
    concept: { ar: 'دليل الحسابات', en: 'Chart of Accounts' },
    odoo: 'Chart of Accounts',
    quickbooks: 'Chart of Accounts',
    zohoBooks: 'Chart of Accounts',
    xero: 'Chart of Accounts',
    qoyod: 'شجرة الحسابات',
    daftra: 'دليل الحسابات'
  }
];

export const ERP_FLOW_EXAMPLES: ErpFlowExample[] = [
  {
    id: 'sales_invoice',
    title: { ar: '1. اعتماد فاتورة بيع آجلة (جرد مستمر)', en: '1. Post Credit Sales Invoice (Perpetual)' },
    triggerAction: {
      ar: 'إصدار واعتماد فاتورة مبيعات للعميل بقيمة 10,000.000 د.ل (تكلفة البضاعة المباعة 6,500.000 د.ل).',
      en: 'Approve a customer sales invoice for 10,000.000 LYD (Cost of Goods Sold: 6,500.000 LYD).'
    },
    explanation: {
      ar: 'يولّد النظام السحابي قيداً مزدوجاً مركباً: يثبت المديونية على العميل وإيراد المبيعات، وفي نفس اللحظة يثبت تكلفة البضاعة المباعة ويخفض المخزون.',
      en: 'The cloud ERP posts a compound entry: recognizing Accounts Receivable and Sales Revenue, while simultaneously recording COGS and reducing Inventory.'
    },
    currencyCode: 'LYD',
    minorUnit: 3,
    journalLines: [
      { account: '1100', side: 'debit', amount: 10000000 },
      { account: '4010', side: 'credit', amount: 10000000 },
      { account: '5010', side: 'debit', amount: 6500000 },
      { account: '1200', side: 'credit', amount: 6500000 }
    ],
    accountLabels: {
      '1100': { ar: 'العملاء (الذمم المدينة)', en: 'Accounts Receivable' },
      '4010': { ar: 'إيرادات المبيعات', en: 'Sales Revenue' },
      '5010': { ar: 'تكلفة البضاعة المباعة', en: 'Cost of Goods Sold' },
      '1200': { ar: 'المخزون السلعي', en: 'Merchandise Inventory' }
    }
  },
  {
    id: 'customer_receipt',
    title: { ar: '2. تسجيل سند قبض (تحصيل من عميل)', en: '2. Register Customer Payment Receipt' },
    triggerAction: {
      ar: 'تحصيل مبلغ 10,000.000 د.ل من العميل بتحويل مصرفي وربطه بالفاتورة المفتوحة.',
      en: 'Collect 10,000.000 LYD from customer via bank transfer and match against open invoice.'
    },
    explanation: {
      ar: 'عند تسجيل التحصيل وربطه بالفاتورة، يزيد رصيد الحساب البنكي ويُقفل الرصيد المفتوح في حساب العملاء.',
      en: 'Matching the payment against the invoice increases Cash at Bank and clears the open Accounts Receivable balance.'
    },
    currencyCode: 'LYD',
    minorUnit: 3,
    journalLines: [
      { account: '1010', side: 'debit', amount: 10000000 },
      { account: '1100', side: 'credit', amount: 10000000 }
    ],
    accountLabels: {
      '1010': { ar: 'النقدية بالمصرف', en: 'Cash at Bank' },
      '1100': { ar: 'العملاء (الذمم المدينة)', en: 'Accounts Receivable' }
    }
  },
  {
    id: 'supplier_bill',
    title: { ar: '3. اعتماد فاتورة شراء من مورد', en: '3. Post Supplier Purchase Bill' },
    triggerAction: {
      ar: 'اعتماد فاتورة شراء مخزون سلعي بالأجل بقيمة 8,000.000 د.ل.',
      en: 'Post a credit supplier bill for merchandise inventory worth 8,000.000 LYD.'
    },
    explanation: {
      ar: 'تزيد فاتورة المورد المعتمدة رصيد المخزون السلعي وتنشئ التزاماً دائناً في حساب الموردين.',
      en: 'Posting the vendor bill increases Merchandise Inventory and records a credit liability in Accounts Payable.'
    },
    currencyCode: 'LYD',
    minorUnit: 3,
    journalLines: [
      { account: '1200', side: 'debit', amount: 8000000 },
      { account: '2010', side: 'credit', amount: 8000000 }
    ],
    accountLabels: {
      '1200': { ar: 'المخزون السلعي', en: 'Merchandise Inventory' },
      '2010': { ar: 'الموردون (الذمم الدائنة)', en: 'Accounts Payable' }
    }
  },
  {
    id: 'vendor_payment',
    title: { ar: '4. سداد فاتورة مورد (سند صرف)', en: '4. Pay Supplier Bill (Outbound Payment)' },
    triggerAction: {
      ar: 'سداد مبلغ 8,000.000 د.ل للمورد بشيك مصرفي وتسوية الفاتورة المستحقة.',
      en: 'Pay 8,000.000 LYD to vendor by bank check and settle the open bill.'
    },
    explanation: {
      ar: 'يُغلق السند التزام المورد في الجانب المدين ويخفض النقدية بالمصرف في الجانب الدائن.',
      en: 'The outbound payment debits Accounts Payable to clear the obligation and credits Cash at Bank.'
    },
    currencyCode: 'LYD',
    minorUnit: 3,
    journalLines: [
      { account: '2010', side: 'debit', amount: 8000000 },
      { account: '1010', side: 'credit', amount: 8000000 }
    ],
    accountLabels: {
      '2010': { ar: 'الموردون (الذمم الدائنة)', en: 'Accounts Payable' },
      '1010': { ar: 'النقدية بالمصرف', en: 'Cash at Bank' }
    }
  },
  {
    id: 'sales_credit_note',
    title: { ar: '5. إصدار إشعار دائن للمبيعات (مرتجع)', en: '5. Issue Sales Credit Note (Return)' },
    triggerAction: {
      ar: 'إصدار إشعار دائن للعميل بقيمة 2,000.000 د.ل عن بضاعة مرتجعة سليمة تكلفتها 1,300.000 د.ل.',
      en: 'Issue a 2,000.000 LYD credit note for returned intact goods costing 1,300.000 LYD.'
    },
    explanation: {
      ar: 'يعكس الإشعار الدائن أثر البيع عبر إثبات مردودات المبيعات وتخفيض رصيد العميل، وإعادة تكلفة البضاعة للمخزون.',
      en: 'The credit note reverses the sale via Sales Returns against Accounts Receivable, and restores returned cost to Inventory.'
    },
    currencyCode: 'LYD',
    minorUnit: 3,
    journalLines: [
      { account: '4020', side: 'debit', amount: 2000000 },
      { account: '1100', side: 'credit', amount: 2000000 },
      { account: '1200', side: 'debit', amount: 1300000 },
      { account: '5010', side: 'credit', amount: 1300000 }
    ],
    accountLabels: {
      '4020': { ar: 'مردودات ومسموحات المبيعات', en: 'Sales Returns & Allowances' },
      '1100': { ar: 'العملاء (الذمم المدينة)', en: 'Accounts Receivable' },
      '1200': { ar: 'المخزون السلعي', en: 'Merchandise Inventory' },
      '5010': { ar: 'تكلفة البضاعة المباعة', en: 'Cost of Goods Sold' }
    }
  },
  {
    id: 'bank_reconciliation',
    title: { ar: '6. مطابقة التسوية البنكية (عمولات مصرفية)', en: '6. Bank Reconciliation Adjustment (Bank Fees)' },
    triggerAction: {
      ar: 'ظهور عمولة خدمات مصرفية في كشف البنك بقيمة 150.000 د.ل غير مسجلة في الدفاتر.',
      en: 'Bank statement shows 150.000 LYD service charges not yet recorded in company books.'
    },
    explanation: {
      ar: 'عند المطابقة في شاشة التسوية البنكية، يولّد النظام قيد تسوية يثبت المصروفات البنكية ويخفض رصيد المصرف الدفتري.',
      en: 'Confirming the reconciliation line generates an adjusting entry debiting Bank Charges and crediting Cash at Bank.'
    },
    currencyCode: 'LYD',
    minorUnit: 3,
    journalLines: [
      { account: '5150', side: 'debit', amount: 150000 },
      { account: '1010', side: 'credit', amount: 150000 }
    ],
    accountLabels: {
      '5150': { ar: 'مصروفات وعمولات بنكية', en: 'Bank Charges & Fees' },
      '1010': { ar: 'النقدية بالمصرف', en: 'Cash at Bank' }
    }
  }
];

export const VAT_RATE_RULES: VatRateRule[] = [
  {
    id: 'sa_15',
    country: { ar: 'المملكة العربية السعودية (KSA)', en: 'Kingdom of Saudi Arabia (KSA)' },
    ratePercent: 15,
    isHypotheticalTraining: false,
    effectiveDate: '2020-07-01',
    verifiedAt: '2026-12-24',
    source: {
      ar: 'هيئة الزكاة والضريبة والجمارك (ZATCA) — اللائحة التنفيذية لضريبة القيمة المضافة',
      en: 'Zakat, Tax and Customs Authority (ZATCA) — VAT Implementing Regulations'
    }
  },
  {
    id: 'ae_5',
    country: { ar: 'الإمارات العربية المتحدة (UAE)', en: 'United Arab Emirates (UAE)' },
    ratePercent: 5,
    isHypotheticalTraining: false,
    effectiveDate: '2018-01-01',
    verifiedAt: '2026-12-24',
    source: {
      ar: 'الهيئة الاتحادية للضرائب (FTA) — المرسوم بقانون اتحادي رقم 8 لسنة 2017',
      en: 'Federal Tax Authority (FTA) — Federal Decree-Law No. 8 of 2017'
    }
  },
  {
    id: 'eg_14',
    country: { ar: 'جمهورية مصر العربية (Egypt)', en: 'Arab Republic of Egypt (Egypt)' },
    ratePercent: 14,
    isHypotheticalTraining: false,
    effectiveDate: '2017-07-01',
    verifiedAt: '2026-12-24',
    source: {
      ar: 'مصلحة الضرائب المصرية (ETA) — قانون الضريبة على القيمة المضافة رقم 67 لسنة 2016',
      en: 'Egyptian Tax Authority (ETA) — VAT Law No. 67 of 2016'
    }
  },
  {
    id: 'training_10',
    country: { ar: 'نسبة عامة — افتراضية للتدريب', en: 'General Rate — Hypothetical for Training' },
    ratePercent: 10,
    isHypotheticalTraining: true,
    effectiveDate: '2026-01-01',
    verifiedAt: '2026-12-24',
    source: {
      ar: 'افتراضية للتدريب (ليست نسبة قانونية لدولة بعينها)',
      en: 'Hypothetical for Training (Not a statutory rate of a specific jurisdiction)'
    }
  }
];

export function calculateVat(
  amountMinor: number,
  ratePercent: number,
  mode: 'exclusive' | 'inclusive'
): VatCalculationResult {
  if (!Number.isSafeInteger(amountMinor) || amountMinor < 0 || !Number.isFinite(ratePercent) || ratePercent < 0 || ratePercent > 100) throw new RangeError('Invalid VAT amount or rate');
  const safeAmount = amountMinor;
  const rate = ratePercent;
  const rateMilli = Math.round(rate * 1000);

  if (mode === 'exclusive') {
    const vat = mulDivHalfAway(safeAmount,rateMilli,100000);
    return {
      netAmountMinor: safeAmount,
      vatAmountMinor: vat,
      grossAmountMinor: sumMinor(safeAmount,vat),
      ratePercent: rate,
      mode
    };
  }

  const net = mulDivHalfAway(safeAmount,100000,100000+rateMilli);
  const vat = safeAmount - net;
  return {
    netAmountMinor: net,
    vatAmountMinor: vat,
    grossAmountMinor: safeAmount,
    ratePercent: rate,
    mode
  };
}

export function calculateNetVatPayable(
  outputVatMinor: number,
  inputVatMinor: number
): { netPayableMinor: number; isRefundOrCredit: boolean } {
  const diff = Math.round(outputVatMinor) - Math.round(inputVatMinor);
  return {
    netPayableMinor: diff,
    isRefundOrCredit: diff < 0
  };
}

export function calculateZakat(
  zakatableAssetsMinor: number,
  deductibleLiabilitiesMinor: number,
  nisabThresholdMinor: number,
  calendar: 'hijri' | 'gregorian' = 'hijri'
): ZakatCalculationResult {
  if (![zakatableAssetsMinor,deductibleLiabilitiesMinor,nisabThresholdMinor].every(n => Number.isSafeInteger(n) && n >= 0)) throw new RangeError('Invalid zakat amount');
  const assets = zakatableAssetsMinor;
  const liabilities = deductibleLiabilitiesMinor;
  const nisab = nisabThresholdMinor;
  const base = Math.max(0, assets - liabilities);
  const meetsNisab = base >= nisab;
  const due = meetsNisab ? mulDivHalfAway(base, calendar === 'hijri' ? 2500 : 2577, 100000) : 0;

  return {
    zakatableAssetsMinor: assets,
    deductibleLiabilitiesMinor: liabilities,
    zakatBaseMinor: base,
    zakatDueMinor: due,
    ratePercent: calendar === 'hijri' ? 2.5 : 2.577,
    meetsNisab
  };
}

export function verifyAllErpFlowsBalanced(): boolean {
  return ERP_FLOW_EXAMPLES.every((flow) => isBalanced(flow.journalLines));
}