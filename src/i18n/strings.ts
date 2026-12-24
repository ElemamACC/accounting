import type { Lang, LocalizedText } from '../domain/types.js';

export const UI_STRINGS = {
  appName: {
    ar: 'المدرب المحاسبي التفاعلي',
    en: 'Interactive Accounting Trainer'
  },
  tagline: {
    ar: 'تدرّب على الدورة المحاسبية الكاملة وفق معيار IFRS 18',
    en: 'Practice the Full Accounting Cycle under IFRS 18'
  },
  modePractice: {
    ar: 'وضع التدريب الموجه',
    en: 'Guided Practice'
  },
  modeExam: {
    ar: 'وضع الاختبار التقييمي',
    en: 'Assessment Exam'
  },
  startNewAttempt: {
    ar: 'بدء محاولة جديدة',
    en: 'Start New Attempt'
  },
  resumeAttempt: {
    ar: 'استكمال المحاولة السابقة',
    en: 'Resume Previous Attempt'
  },
  stageSetup: {
    ar: 'تأسيس دليل الحسابات',
    en: 'Chart of Accounts Setup'
  },
  stageDocument: {
    ar: 'فحص المستندات',
    en: 'Document Inspection'
  },
  stageJournal: {
    ar: 'قيود اليومية',
    en: 'Journal Entries'
  },
  stageAdjustment: {
    ar: 'قيود التسوية',
    en: 'Adjusting Entries'
  },
  stageStatements: {
    ar: 'القوائم المالية والإقفال',
    en: 'Financial Statements & Closing'
  },
  trainingWatermark: {
    ar: 'مستند وهمي للتدريب فقط',
    en: 'SAMPLE DOCUMENT FOR TRAINING ONLY'
  },
  groupAsset: {
    ar: 'الأصول',
    en: 'Assets'
  },
  groupLiability: {
    ar: 'الالتزامات',
    en: 'Liabilities'
  },
  groupEquity: {
    ar: 'حقوق الملكية',
    en: 'Equity'
  },
  groupRevenue: {
    ar: 'الإيرادات',
    en: 'Revenues'
  },
  groupExpense: {
    ar: 'المصروفات',
    en: 'Expenses'
  },
  bucketOperating: {
    ar: 'قائمة الدخل: التشغيل (IFRS 18)',
    en: 'P&L: Operating (IFRS 18)'
  },
  bucketInvesting: {
    ar: 'قائمة الدخل: الاستثمار (IFRS 18)',
    en: 'P&L: Investing (IFRS 18)'
  },
  bucketFinancing: {
    ar: 'قائمة الدخل: التمويل (IFRS 18)',
    en: 'P&L: Financing (IFRS 18)'
  },
  bucketIncomeTax: {
    ar: 'قائمة الدخل: ضرائب الدخل',
    en: 'P&L: Income Tax'
  },
  bucketDiscontinued: {
    ar: 'قائمة الدخل: العمليات المتوقفة',
    en: 'P&L: Discontinued Operations'
  },
  bucketCurrentAsset: {
    ar: 'المركز المالي: أصول متداولة',
    en: 'Balance Sheet: Current Assets'
  },
  bucketNonCurrentAsset: {
    ar: 'المركز المالي: أصول غير متداولة',
    en: 'Balance Sheet: Non-Current Assets'
  },
  bucketContraAsset: {
    ar: 'المركز المالي: مقابل أصول',
    en: 'Balance Sheet: Contra Asset'
  },
  bucketCurrentLiability: {
    ar: 'المركز المالي: التزامات متداولة',
    en: 'Balance Sheet: Current Liabilities'
  },
  bucketNonCurrentLiability: {
    ar: 'المركز المالي: التزامات غير متداولة',
    en: 'Balance Sheet: Non-Current Liabilities'
  },
  bucketEquity: {
    ar: 'المركز المالي: حقوق الملكية',
    en: 'Balance Sheet: Equity'
  },
  balanceCautionNote: {
    ar: 'تنبيه محاسبي: توازن معادلة الميزانية وحده لا يعني صحة تصنيف جميع البنود.',
    en: 'Accounting Note: Balance sheet equality alone does not guarantee every line item is classified accurately.'
  },
  debit: {
    ar: 'مدين',
    en: 'Debit'
  },
  credit: {
    ar: 'دائن',
    en: 'Credit'
  },
  account: {
    ar: 'الحساب',
    en: 'Account'
  },
  amount: {
    ar: 'المبلغ',
    en: 'Amount'
  },
  addLine: {
    ar: 'إضافة سطر',
    en: 'Add Line'
  },
  submitStep: {
    ar: 'اعتماد الإجابة',
    en: 'Submit Answer'
  },
  nextStep: {
    ar: 'الخطوة التالية',
    en: 'Next Step'
  },
  scoreLabel: {
    ar: 'الدرجة',
    en: 'Score'
  },
  balancedLabel: {
    ar: 'متوازن',
    en: 'Balanced'
  },
  unbalancedLabel: {
    ar: 'غير متوازن',
    en: 'Unbalanced'
  },
  exportBackup: {
    ar: 'تصدير نسخة احتياطية',
    en: 'Export Backup'
  },
  importBackup: {
    ar: 'استيراد نسخة احتياطية',
    en: 'Import Backup'
  },
  languageToggle: {
    ar: 'English',
    en: 'العربية'
  }
} as const satisfies Record<string, LocalizedText>;

export type UiKey = keyof typeof UI_STRINGS;

export function t(key: UiKey, lang: Lang): string {
  return UI_STRINGS[key][lang];
}

export function pickText(text: LocalizedText, lang: Lang): string {
  return text[lang];
}

export function formatMoney(minorUnits: number, minorUnitDigits: number, currencyCode: string, lang: Lang): string {
  const divisor = 10 ** minorUnitDigits;
  const value = minorUnits / divisor;
  const formatted = value.toLocaleString(lang === 'ar' ? 'ar-LY' : 'en-US', {
    minimumFractionDigits: minorUnitDigits,
    maximumFractionDigits: minorUnitDigits
  });
  return `${formatted} ${currencyCode}`;
}
