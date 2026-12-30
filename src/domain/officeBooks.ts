export interface ToolGuideItem { icon: string; arTitle: string; enTitle: string; usage: string; example: string; }
export interface GuideBook { id: string; arName: string; enName: string; color: string; items: ToolGuideItem[]; }

export const OFFICE_BOOKS: GuideBook[] = [
  { id: 'excel', arName: 'دليل Excel المحاسبي المتقدم', enName: 'Advanced Excel for Accountants', color: '#047857', items: [
    { icon: 'Σ', arTitle: 'الجمع الشرطي والتلقائي', enTitle: 'AutoSum & SUMIFS', usage: 'تجميع قيود حساب أو مركز تكلفة خلال فترة محددة.', example: '=SUMIFS(Amounts, Accounts, "4010", Dates, ">=2026-01-01")' },
    { icon: '🔍', arTitle: 'البحث والمطابقة الحديثة', enTitle: 'XLOOKUP & IFERROR', usage: 'جلب اسم الحساب أو سعر الصنف تلقائياً مع معالجة الأخطاء.', example: '=IFERROR(XLOOKUP(A2, Code, Name), "غير موجود")' },
    { icon: '📊', arTitle: 'الجداول المحورية والتحليل', enTitle: 'Pivot Tables & Slicers', usage: 'تلخيص آلاف القيود واستخراج ميزان المراجعة في ثوانٍ.', example: 'Insert -> PivotTable -> Rows: Account, Values: Sum(Debit-Credit)' },
    { icon: '💰', arTitle: 'دوال التقييم والتمويل', enTitle: 'XNPV, XIRR & PMT', usage: 'حساب القيمة الحالية الصافية والعائد الداخلي للتدفقات غير المنتظمة.', example: '=XNPV(12%, CashFlows, Dates)' },
    { icon: '🛡️', arTitle: 'منع أخطاء الإدخال', enTitle: 'Data Validation & Conditional Formatting', usage: 'تقييد الإدخال بقائمة الدليل وتلوين القيود غير المتوازنة تلقائياً.', example: 'Data -> Data Validation -> List: =AccountsList' }
  ]},
  { id: 'word', arName: 'دليل Word للتقارير المالية', enName: 'Word Financial Reports', color: '#0369a1', items: [
    { icon: '📑', arTitle: 'أنماط العناوين والفهرس', enTitle: 'Styles & Table of Contents', usage: 'تنظيم القوائم المالية والإيضاحات المتممة وتوليد الفهرس آلياً.', example: 'References -> Table of Contents' },
    { icon: '✉️', arTitle: 'دمج المراسلات للمصادقات', enTitle: 'Mail Merge Confirmations', usage: 'إصدار مئات مصادقات العملاء والموردين والبنوك من ملف Excel.', example: 'Mailings -> Start Mail Merge' },
    { icon: '🔒', arTitle: 'تتبع المراجعة والحماية', enTitle: 'Track Changes & Restrict', usage: 'تتبع تعديلات المراجع الخارجي وقفل النسخة النهائية بكلمة مرور.', example: 'Review -> Track Changes' }
  ]},
  { id: 'ppt', arName: 'دليل PowerPoint للعروض الإدارية', enName: 'PowerPoint Executive Decks', color: '#b45309', items: [
    { icon: '🎨', arTitle: 'الشريحة الرئيسية', enTitle: 'Slide Master', usage: 'توحيد شعار الشركة وألوانها في كافة شرائح مجلس الإدارة.', example: 'View -> Slide Master' },
    { icon: '📈', arTitle: 'مخطط الشلال المالي', enTitle: 'Financial Waterfall Chart', usage: 'عرض رحلة الإيرادات حتى صافي الربح ومصادر السيولة بصرياً.', example: 'Insert -> Chart -> Waterfall' }
  ]},
  { id: 'access', arName: 'دليل Access لقواعد البيانات', enName: 'Access Accounting DB', color: '#be123c', items: [
    { icon: '🗄️', arTitle: 'تصميم الجداول والعملة', enTitle: 'Table Design & Currency', usage: 'بناء جداول الحسابات والقيود بنوع Currency لمنع أخطاء التقريب.', example: 'Primary Key: AccountCode (Indexed, No Duplicates)' },
    { icon: '🔗', arTitle: 'العلاقات والتكامل المرجعي', enTitle: 'Relationships (1-to-Many)', usage: 'منع حذف أي حساب مرتبط بقيود مسجلة في دفتر اليومية.', example: 'Enforce Referential Integrity' }
  ]},
  { id: 'data', arName: 'دليل تحليل البيانات المالية', enName: 'Financial Data Analysis', color: '#7e22ce', items: [
    { icon: '🧹', arTitle: 'تنظيف ودمج البيانات', enTitle: 'Power Query (ETL)', usage: 'استيراد كشوف البنوك والفروع وتنظيفها وتوحيدها آلياً.', example: 'Data -> Get Data -> Transform Data' },
    { icon: '🎯', arTitle: 'تحليل باريتو 80/20', enTitle: 'Pareto 80/20 Analysis', usage: 'تحديد أهم 20% من العملاء أو الأصناف المحققة لـ 80% من الأرباح.', example: 'Cumulative % of Total Profit' }
  ]}
];