import type { LocalizedText } from './types.js';

export interface AccountingRuleSummary {
  id: string;
  title: LocalizedText;
  summary: LocalizedText;
  example: LocalizedText;
  question: LocalizedText;
  answer: LocalizedText;
  source: LocalizedText;
  reviewedAt: string;
}

export interface GuideAccountItem {
  code: string;
  group: 'asset' | 'liability' | 'equity' | 'revenue' | 'expense';
  name: LocalizedText;
  normalSide: 'debit' | 'credit';
  description: LocalizedText;
}

export interface GlossaryTerm {
  en: string;
  ar: string;
  display: string;
  speech: string;
  phoneticAr: string;
}

export interface StatementGuideItem {
  id: 'income' | 'balance' | 'cashflow';
  title: LocalizedText;
  explanation: LocalizedText;
  audioPath: string;
  source: LocalizedText;
  reviewedAt: string;
}

export const CHART_DISCLAIMER: LocalizedText = {
  ar: 'تنويه: المعايير الدولية للتقارير المالية (IFRS) لا تفرض شجرة حسابات موحدة؛ الترقيم التالي نموذج تعليمي استرشادي.',
  en: 'Note: IFRS does not mandate a uniform chart of accounts; the numbering below is an instructional guide.'
};

export const ACCOUNTING_RULES: AccountingRuleSummary[] = [
  {
    id: 'accrual',
    title: { ar: 'أساس الاستحقاق المحاسبي', en: 'Accrual Basis of Accounting' },
    summary: {
      ar: 'تُثبت المعاملات والأحداث عند وقوعها واكتساب الحق أو نشوء الالتزام، وليس عند قبض أو دفع النقدية.',
      en: 'Transactions are recognized when they occur and rights/obligations arise, not when cash is received or paid.'
    },
    example: {
      ar: 'تقديم خدمة استشارية في يناير وتحصيل قيمتها في فبراير: يُسجل الإيراد في يناير.',
      en: 'Consulting service delivered in January and collected in February: revenue is recorded in January.'
    },
    question: {
      ar: 'سؤال سريع: سُدد إيجار سنة كاملة مقدماً في 1 مارس؛ هل يُسجل كله مصروفاً في مارس؟',
      en: 'Quick check: 12-month rent paid upfront on March 1; is it all expensed in March?'
    },
    answer: {
      ar: 'لا، يُثبت كأصل (إيجار مدفوع مقدماً) ويُحمل كل شهر بما يخصه فقط (1/12).',
      en: 'No, record as Prepaid Rent (asset) and expense 1/12 each month.'
    },
    source: {
      ar: 'الإطار المفاهيمي للتقارير المالية IASB (2018) - فقرة 1.17',
      en: 'IASB Conceptual Framework (2018) - Para 1.17'
    },
    reviewedAt: '2026-12-24'
  },
  {
    id: 'matching',
    title: { ar: 'ربط المصروفات بالإيرادات (المقابلة)', en: 'Expense Recognition & Matching' },
    summary: {
      ar: 'تُحمّل الفترة المحاسبية بالمصروفات التي ساهمت في تحقيق إيرادات تلك الفترة نفسها.',
      en: 'Expenses incurred to generate revenues are recognized in the same reporting period as those revenues.'
    },
    example: {
      ar: 'إثبات مصروف إهلاك المعدات وتكلفة البضاعة المباعة في نفس فترة البيع.',
      en: 'Recognizing equipment depreciation and cost of goods sold in the period of sale.'
    },
    question: {
      ar: 'سؤال سريع: متى يُعترف بتكلفة المخزون كمصروف (تكلفة بضاعة مباعة)؟',
      en: 'Quick check: When is inventory cost recognized as Cost of Goods Sold?'
    },
    answer: {
      ar: 'عند بيع البضاعة للعميل وتحقق إيراد المبيعات، وليس عند شرائها.',
      en: 'When the goods are sold to the customer, not when purchased.'
    },
    source: {
      ar: 'الإطار المفاهيمي IASB (2018) - فقرة 5.5',
      en: 'IASB Conceptual Framework (2018) - Para 5.5'
    },
    reviewedAt: '2026-12-24'
  },
  {
    id: 'prudence',
    title: { ar: 'الحذر والحيطة عند التقدير', en: 'Prudence under Uncertainty' },
    summary: {
      ar: 'ممارسة الحذر عند إصدار الأحكام في ظروف عدم التأكد بحيث لا تُضخّم الأصول أو الإيرادات ولا تُقلل الالتزامات، دون تعمد تخفيض الأصول أو الأرباح.',
      en: 'Exercising caution under uncertainty so assets/income are not overstated and liabilities/expenses are not understated, without deliberate understatement.'
    },
    example: {
      ar: 'تكوين مخصص خسائر ائتمانية متوقعة للذمم المدينة المشكوك في تحصيلها.',
      en: 'Recognizing expected credit loss allowance for doubtful receivables.'
    },
    question: {
      ar: 'سؤال سريع: هل يسمح مبدأ الحذر بتكوين احتياطيات سرية لتخفيض الأرباح عمداً؟',
      en: 'Quick check: Does prudence allow deliberate understatement of profits?'
    },
    answer: {
      ar: 'لا، الحياد يقتضي عدم المبالغة وعدم التخفيض المتعمد.',
      en: 'No, neutrality prohibits both overstatement and deliberate understatement.'
    },
    source: {
      ar: 'الإطار المفاهيمي IASB (2018) - فقرة 2.16',
      en: 'IASB Conceptual Framework (2018) - Para 2.16'
    },
    reviewedAt: '2026-12-24'
  },
  {
    id: 'historical_cost',
    title: { ar: 'التكلفة التاريخية وحدودها', en: 'Historical Cost & Its Limitations' },
    summary: {
      ar: 'تُقاس الأصول والالتزامات مبدئياً بقيمتها وقت الاقتناء، لكنها قد لا تعكس القيمة السوقية الحالية عند ارتفاع التضخم أو تغير الأسعار.',
      en: 'Assets and liabilities are initially measured at acquisition cost, though it may not reflect current market value during inflation.'
    },
    example: {
      ar: 'تسجيل المعدات بتكلفة شرائها 6,000 د.ل مطروحاً منها مجمع الإهلاك.',
      en: 'Recording equipment at 6,000 LYD purchase cost less accumulated depreciation.'
    },
    question: {
      ar: 'سؤال سريع: ما الأثر الرئيسي للتضخم المرتفع على القوائم المعدة بالتكلفة التاريخية؟',
      en: 'Quick check: What is a key limitation of historical cost during high inflation?'
    },
    answer: {
      ar: 'قد تظهر الأصول القديمة بأقل من قيمتها الاستبدالية الحالية وتُضخّم الأرباح الاسمية.',
      en: 'Older assets may be stated below current replacement cost, overstating nominal profits.'
    },
    source: {
      ar: 'الإطار المفاهيمي IASB (2018) - فقرات 6.4 إلى 6.9',
      en: 'IASB Conceptual Framework (2018) - Paras 6.4-6.9'
    },
    reviewedAt: '2026-12-24'
  },
  {
    id: 'double_entry',
    title: { ar: 'نظام القيد المزدوج', en: 'Double-Entry Bookkeeping' },
    summary: {
      ar: 'لكل عملية مالية طرفان متساويان في القيمة: طرف مدين (Debit) وطرف دائن (Credit)، مما يحافظ على توازن المعادلة المحاسبية.',
      en: 'Every transaction affects at least two accounts with equal total debits and credits, keeping the accounting equation balanced.'
    },
    example: {
      ar: 'إيداع رأس مال 20,000 د.ل في المصرف: 20,000 مدين المصرف / 20,000 دائن رأس المال.',
      en: 'Depositing 20,000 LYD capital: Debit Bank 20,000 / Credit Capital 20,000.'
    },
    question: {
      ar: 'سؤال سريع: هل يمكن أن يتضمن القيد الواحد ثلاثة حسابات؟',
      en: 'Quick check: Can a single journal entry involve three accounts?'
    },
    answer: {
      ar: 'نعم (قيد مركب)، بشرط تساوي مجموع الجانب المدين مع مجموع الجانب الدائن.',
      en: 'Yes (compound entry), provided total debits equal total credits.'
    },
    source: {
      ar: 'المبادئ المحاسبية المتعارف عليها ومعيار IAS 1',
      en: 'Foundational Accounting Principles & IAS 1'
    },
    reviewedAt: '2026-12-24'
  }
];

export const EDUCATIONAL_CHART: GuideAccountItem[] = [
  { code: '1110', group: 'asset', name: { ar: 'النقدية بالمصرف', en: 'Cash at Bank' }, normalSide: 'debit', description: { ar: 'أصل متداول يمثل الأرصدة المصرفية المتاحة.', en: 'Current asset representing available bank balances.' } },
  { code: '1120', group: 'asset', name: { ar: 'الذمم المدينة (العملاء)', en: 'Accounts Receivable' }, normalSide: 'debit', description: { ar: 'مبالغ مستحقة على العملاء مقابل خدمات أو مبيعات آجلة.', en: 'Amounts owed by customers for credit sales/services.' } },
  { code: '1140', group: 'asset', name: { ar: 'مصروفات مدفوعة مقدماً', en: 'Prepaid Expenses' }, normalSide: 'debit', description: { ar: 'مبالغ مدفوعة عن فترات مالية لاحقة.', en: 'Payments made for future accounting periods.' } },
  { code: '1510', group: 'asset', name: { ar: 'الممتلكات والمعدات', en: 'Property & Equipment' }, normalSide: 'debit', description: { ar: 'أصول غير متداولة تُستخدم في النشاط التشغيلي.', en: 'Non-current assets used in operations.' } },
  { code: '1590', group: 'asset', name: { ar: 'مجمع الإهلاك (حساب مقابل)', en: 'Accumulated Depreciation (Contra)' }, normalSide: 'credit', description: { ar: 'حساب مقابل للأصل يُطرح من تكلفة المعدات.', en: 'Contra-asset account deducted from equipment cost.' } },
  { code: '2110', group: 'liability', name: { ar: 'الذمم الدائنة (الموردون)', en: 'Accounts Payable' }, normalSide: 'credit', description: { ar: 'التزامات قصيرة الأجل تجاه الموردين.', en: 'Short-term obligations owed to suppliers.' } },
  { code: '2120', group: 'liability', name: { ar: 'مصروفات مستحقة الدفع', en: 'Accrued Liabilities' }, normalSide: 'credit', description: { ar: 'مصروفات تخص الفترة ولم تُسدد بعد.', en: 'Incurred expenses not yet paid at period-end.' } },
  { code: '2210', group: 'liability', name: { ar: 'إيرادات غير مكتسبة (مقدمة)', en: 'Unearned Revenue' }, normalSide: 'credit', description: { ar: 'مبالغ مقبوضة مقدماً قبل أداء الخدمة.', en: 'Cash collected before delivering goods/services.' } },
  { code: '3100', group: 'equity', name: { ar: 'رأس المال', en: 'Share / Owner Capital' }, normalSide: 'credit', description: { ar: 'مساهمات الملاك في تمويل المنشأة.', en: 'Owners capital contributions to the entity.' } },
  { code: '3200', group: 'equity', name: { ar: 'الأرباح المبقاة', en: 'Retained Earnings' }, normalSide: 'credit', description: { ar: 'الأرباح المتراكمة المحتجزة داخل المنشأة.', en: 'Cumulative net profits retained in the business.' } },
  { code: '3900', group: 'equity', name: { ar: 'ملخص الدخل', en: 'Income Summary' }, normalSide: 'credit', description: { ar: 'حساب وسيط مؤقت لإقفال الإيرادات والمصروفات.', en: 'Temporary clearing account used during closing.' } },
  { code: '4100', group: 'revenue', name: { ar: 'إيرادات النشاط التشغيلي', en: 'Operating Revenue' }, normalSide: 'credit', description: { ar: 'التدفقات الداخلة من النشاط الرئيسي للمنشأة.', en: 'Inflows arising from ordinary core activities.' } },
  { code: '5100', group: 'expense', name: { ar: 'مصروف الرواتب والأجور', en: 'Salaries & Wages Expense' }, normalSide: 'debit', description: { ar: 'تكلفة خدمات الموظفين خلال الفترة.', en: 'Cost of employee services during the period.' } },
  { code: '5200', group: 'expense', name: { ar: 'مصروف الإيجار', en: 'Rent Expense' }, normalSide: 'debit', description: { ar: 'ما يخص الفترة من إيجار مقرات العمل.', en: 'Lease/rent cost attributable to the period.' } },
  { code: '5300', group: 'expense', name: { ar: 'مصروف الإهلاك', en: 'Depreciation Expense' }, normalSide: 'debit', description: { ar: 'توزيع تكلفة الأصل الثابت على عمره الإنتاجي.', en: 'Systematic allocation of asset cost over useful life.' } }
];

export const GLOSSARY_TERMS: GlossaryTerm[] = [
  { en: 'Debit', ar: 'مدين', display: 'Dr. (Debit)', speech: 'Debit', phoneticAr: 'دِبِت' },
  { en: 'Credit', ar: 'دائن', display: 'Cr. (Credit)', speech: 'Credit', phoneticAr: 'كْرِدِت' },
  { en: 'Asset', ar: 'أصل', display: 'Asset', speech: 'Asset', phoneticAr: 'آسِت' },
  { en: 'Liability', ar: 'التزام', display: 'Liability', speech: 'Liability', phoneticAr: 'لايَابِلِتي' },
  { en: 'Equity', ar: 'حقوق الملكية', display: 'Equity', speech: 'Equity', phoneticAr: 'إِكْوِتي' },
  { en: 'Revenue', ar: 'إيراد', display: 'Revenue', speech: 'Revenue', phoneticAr: 'رِفِنْيو' },
  { en: 'Expense', ar: 'مصروف', display: 'Expense', speech: 'Expense', phoneticAr: 'إِكْسْبِنْس' },
  { en: 'Journal Entry', ar: 'قيد يومية', display: 'Journal Entry', speech: 'Journal Entry', phoneticAr: 'جُورْنَال إِنْتْرِي' },
  { en: 'General Ledger', ar: 'دفتر الأستاذ العام', display: 'General Ledger (GL)', speech: 'General Ledger', phoneticAr: 'جِنِرَال لِدْجَر' },
  { en: 'Trial Balance', ar: 'ميزان المراجعة', display: 'Trial Balance (TB)', speech: 'Trial Balance', phoneticAr: 'تْرَايَل بَالَانْس' },
  { en: 'Balance Sheet', ar: 'قائمة المركز المالي', display: 'Statement of Financial Position', speech: 'Statement of Financial Position', phoneticAr: 'بَالَانْس شِيت' },
  { en: 'Income Statement', ar: 'قائمة الدخل (الربح أو الخسارة)', display: 'Statement of Profit or Loss', speech: 'Statement of Profit or Loss', phoneticAr: 'إِنْكَم سْتِيتْمِنْت' },
  { en: 'Cash Flow Statement', ar: 'قائمة التدفقات النقدية', display: 'Statement of Cash Flows', speech: 'Statement of Cash Flows', phoneticAr: 'كَاش فْلُو سْتِيتْمِنْت' },
  { en: 'Accrual Basis', ar: 'أساس الاستحقاق', display: 'Accrual Basis', speech: 'Accrual Basis', phoneticAr: 'أَكْرُوَال بَيْسِس' },
  { en: 'Cash Basis', ar: 'الأساس النقدي', display: 'Cash Basis', speech: 'Cash Basis', phoneticAr: 'كَاش بَيْسِس' },
  { en: 'Accounts Receivable', ar: 'الذمم المدينة (العملاء)', display: 'Accounts Receivable (AR)', speech: 'Accounts Receivable', phoneticAr: 'أَكَاوْنْتْس رِسِيفَبْل' },
  { en: 'Accounts Payable', ar: 'الذمم الدائنة (الموردون)', display: 'Accounts Payable (AP)', speech: 'Accounts Payable', phoneticAr: 'أَكَاوْنْتْس بِيَابْل' },
  { en: 'Prepaid Expense', ar: 'مصروف مدفوع مقدماً', display: 'Prepaid Expense', speech: 'Prepaid Expense', phoneticAr: 'بْرِيبَيْد إِكْسْبِنْس' },
  { en: 'Accrued Expense', ar: 'مصروف مستحق', display: 'Accrued Expense', speech: 'Accrued Expense', phoneticAr: 'أَكْرُود إِكْسْبِنْس' },
  { en: 'Unearned Revenue', ar: 'إيراد غير مكتسب (مقدم)', display: 'Unearned Revenue', speech: 'Unearned Revenue', phoneticAr: 'أَن إِيرْنْد رِفِنْيو' },
  { en: 'Depreciation', ar: 'الإهلاك', display: 'Depreciation', speech: 'Depreciation', phoneticAr: 'دِبْرِيشِيَيْشَن' },
  { en: 'Accumulated Depreciation', ar: 'مجمع الإهلاك', display: 'Accumulated Depreciation', speech: 'Accumulated Depreciation', phoneticAr: 'أَكْيُومْيُولَيْتِد دِبْرِيشِيَيْشَن' },
  { en: 'Amortization', ar: 'الإطفاء (للأصول غير الملموسة)', display: 'Amortization', speech: 'Amortization', phoneticAr: 'أَمُورْتَايْزَيْشَن' },
  { en: 'Impairment', ar: 'انخفاض القيمة', display: 'Impairment', speech: 'Impairment', phoneticAr: 'إِمْبِيرْمِنْت' },
  { en: 'Current Assets', ar: 'الأصول المتداولة', display: 'Current Assets', speech: 'Current Assets', phoneticAr: 'كَارَنْت آسِتْس' },
  { en: 'Non-Current Assets', ar: 'الأصول غير المتداولة', display: 'Non-Current Assets', speech: 'Non-Current Assets', phoneticAr: 'نُون كَارَنْت آسِتْس' },
  { en: 'Current Liabilities', ar: 'الالتزامات المتداولة', display: 'Current Liabilities', speech: 'Current Liabilities', phoneticAr: 'كَارَنْت لايَابِلِتِيز' },
  { en: 'Non-Current Liabilities', ar: 'الالتزامات غير المتداولة', display: 'Non-Current Liabilities', speech: 'Non-Current Liabilities', phoneticAr: 'نُون كَارَنْت لايَابِلِتِيز' },
  { en: 'Retained Earnings', ar: 'الأرباح المبقاة', display: 'Retained Earnings', speech: 'Retained Earnings', phoneticAr: 'رِتَيْنْد إِيرْنِنْغْز' },
  { en: 'Share Capital', ar: 'رأس المال', display: 'Share Capital', speech: 'Share Capital', phoneticAr: 'شِير كَابِتَال' },
  { en: 'Drawings', ar: 'المسحوبات الشخصية', display: 'Owner Drawings', speech: 'Owner Drawings', phoneticAr: 'دْرُوِينْغْز' },
  { en: 'Adjusting Entry', ar: 'قيد تسوية', display: 'Adjusting Entry', speech: 'Adjusting Entry', phoneticAr: 'أَدْجَسْتِنْغ إِنْتْرِي' },
  { en: 'Closing Entry', ar: 'قيد إقفال', display: 'Closing Entry', speech: 'Closing Entry', phoneticAr: 'كْلُوزِنْغ إِنْتْرِي' },
  { en: 'Income Summary', ar: 'ملخص الدخل', display: 'Income Summary', speech: 'Income Summary', phoneticAr: 'إِنْكَم سَامَرِي' },
  { en: 'Operating Profit', ar: 'ربح التشغيل', display: 'Operating Profit (IFRS 18)', speech: 'Operating Profit', phoneticAr: 'أُوبِرَيْتِنْغ بْرُوفِت' },
  { en: 'Gross Profit', ar: 'مجمل الربح', display: 'Gross Profit', speech: 'Gross Profit', phoneticAr: 'غْرُوس بْرُوفِت' },
  { en: 'Net Income', ar: 'صافي الربح', display: 'Net Profit / Net Income', speech: 'Net Income', phoneticAr: 'نِت إِنْكَم' },
  { en: 'Cost of Goods Sold', ar: 'تكلفة البضاعة المباعة', display: 'COGS (Cost of Goods Sold)', speech: 'Cost of Goods Sold', phoneticAr: 'كُوسْت أُوف غُودْز سُولْد' },
  { en: 'Inventory', ar: 'المخزون', display: 'Inventory', speech: 'Inventory', phoneticAr: 'إِنْفِنْتُورِي' },
  { en: 'Perpetual Inventory', ar: 'الجرد المستمر', display: 'Perpetual Inventory', speech: 'Perpetual Inventory', phoneticAr: 'بِيرْبِتْشُوَال إِنْفِنْتُورِي' },
  { en: 'Periodic Inventory', ar: 'الجرد الدوري', display: 'Periodic Inventory', speech: 'Periodic Inventory', phoneticAr: 'بِيرِيُودِك إِنْفِنْتُورِي' },
  { en: 'Weighted Average Cost', ar: 'المتوسط المرجح للتكلفة', display: 'Weighted Average Cost', speech: 'Weighted Average Cost', phoneticAr: 'وَيْتِد آفِرِدْج كُوسْت' },
  { en: 'Raw Materials', ar: 'المواد الخام', display: 'Raw Materials', speech: 'Raw Materials', phoneticAr: 'رُو مَاتِيرِيَالْز' },
  { en: 'Work in Process', ar: 'إنتاج تحت التشغيل', display: 'WIP (Work in Process)', speech: 'Work in Process', phoneticAr: 'وُورْك إِن بْرُوسِس' },
  { en: 'Finished Goods', ar: 'الإنتاج التام', display: 'Finished Goods', speech: 'Finished Goods', phoneticAr: 'فِنِشْد غُودْز' },
  { en: 'Manufacturing Overhead', ar: 'التكاليف الصناعية غير المباشرة', display: 'Manufacturing Overhead', speech: 'Manufacturing Overhead', phoneticAr: 'مَانْيُوفَاكْتْشُرِنْغ أُوفَرْهِد' },
  { en: 'Invoice', ar: 'فاتورة', display: 'Invoice', speech: 'Invoice', phoneticAr: 'إِنْفُويْس' },
  { en: 'Receipt', ar: 'إيصال قبض / سداد', display: 'Receipt', speech: 'Receipt', phoneticAr: 'رِسِيت' },
  { en: 'Credit Note', ar: 'إشعار دائن', display: 'Credit Note', speech: 'Credit Note', phoneticAr: 'كْرِدِت نُوت' },
  { en: 'Bank Reconciliation', ar: 'تسوية مصرفية', display: 'Bank Reconciliation', speech: 'Bank Reconciliation', phoneticAr: 'بَانْك رِكُونْسِيلِيَيْشَن' },
  { en: 'Value Added Tax', ar: 'ضريبة القيمة المضافة', display: 'VAT (Value Added Tax)', speech: 'Value Added Tax', phoneticAr: 'فَالْيُو آدِد تَاكْس' },
  { en: 'Input VAT', ar: 'ضريبة المدخلات', display: 'Input VAT', speech: 'Input Value Added Tax', phoneticAr: 'إِنْبُت فَات' },
  { en: 'Output VAT', ar: 'ضريبة المخرجات', display: 'Output VAT', speech: 'Output Value Added Tax', phoneticAr: 'آوْتْبُت فَات' },
  { en: 'Expected Credit Loss', ar: 'الخسائر الائتمانية المتوقعة', display: 'ECL (Expected Credit Loss)', speech: 'Expected Credit Loss', phoneticAr: 'إِكْسْبِكْتِد كْرِدِت لُوس' },
  { en: 'Fiscal Period', ar: 'الفترة المالية', display: 'Fiscal Period', speech: 'Fiscal Period', phoneticAr: 'فِسْكَل بِيرِيُود' },
  { en: 'Chart of Accounts', ar: 'شجرة (دليل) الحسابات', display: 'COA (Chart of Accounts)', speech: 'Chart of Accounts', phoneticAr: 'تْشَارْت أُوف أَكَاوْنْتْس' },
  { en: 'Contra Account', ar: 'حساب مقابل', display: 'Contra Account', speech: 'Contra Account', phoneticAr: 'كُونْتْرَا أَكَاوْنْت' },
  { en: 'Historical Cost', ar: 'التكلفة التاريخية', display: 'Historical Cost', speech: 'Historical Cost', phoneticAr: 'هِسْتُورِكَل كُوسْت' },
  { en: 'Fair Value', ar: 'القيمة العادلة', display: 'Fair Value', speech: 'Fair Value', phoneticAr: 'فِير فَالْيُو' },
  { en: 'Materiality', ar: 'الأهمية النسبية', display: 'Materiality', speech: 'Materiality', phoneticAr: 'مَاتِيرِيَالِتِي' }
];

export const STATEMENT_GUIDES: StatementGuideItem[] = [
  {
    id: 'income',
    title: { ar: 'قائمة الربح أو الخسارة (وفق معيار IFRS 18)', en: 'Statement of Profit or Loss (IFRS 18)' },
    explanation: {
      ar: 'تعرض أداء المنشأة المالي خلال الفترة عبر تصنيف الإيرادات والمصروفات إلى فئات التشغيل والاستثمار والتمويل وضرائب الدخل، وصولاً إلى ربح التشغيل وصافي الربح.',
      en: 'Presents financial performance over the period by classifying income and expenses into Operating, Investing, Financing, and Income Tax categories.'
    },
    audioPath: './audio/guide-income-statement.mp3',
    source: { ar: 'معيار IFRS 18 (العرض والإفصاح في القوائم المالية)', en: 'IFRS 18 Presentation and Disclosure in Financial Statements' },
    reviewedAt: '2026-12-24'
  },
  {
    id: 'balance',
    title: { ar: 'قائمة المركز المالي (الميزانية العمومية)', en: 'Statement of Financial Position' },
    explanation: {
      ar: 'تبين المركز المالي للمنشأة في لحظة زمنية محددة من خلال عرض الأصول (المتداولة وغير المتداولة) ومساواتها بمجموع الالتزامات وحقوق الملكية.',
      en: 'Shows the entity financial position at a specific date where Total Assets equal Total Liabilities plus Equity.'
    },
    audioPath: './audio/guide-balance-sheet.mp3',
    source: { ar: 'معيار IAS 1 / IFRS 18', en: 'IAS 1 / IFRS 18' },
    reviewedAt: '2026-12-24'
  },
  {
    id: 'cashflow',
    title: { ar: 'قائمة التدفقات النقدية', en: 'Statement of Cash Flows' },
    explanation: {
      ar: 'توضح المتحصلات والمدفوعات النقدية الفعلية مقسمة إلى ثلاثة أنشطة: تشغيلية، استثمارية، وتمويلية، وتفسر التغير في رصيد النقدية من أول الفترة إلى آخرها.',
      en: 'Explains actual cash inflows and outflows across Operating, Investing, and Financing activities during the period.'
    },
    audioPath: './audio/guide-cash-flows.mp3',
    source: { ar: 'معيار IAS 7 (قائمة التدفقات النقدية)', en: 'IAS 7 Statement of Cash Flows' },
    reviewedAt: '2026-12-24'
  }
];
