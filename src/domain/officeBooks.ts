export interface ToolGuideItem { icon: string; arTitle: string; enTitle: string; usage: string; example: string; }
export interface GuideBook { id: string; arName: string; enName: string; color: string; items: ToolGuideItem[]; }

export const OFFICE_BOOKS: GuideBook[] = [
  { id: 'excel', arName: 'دليل Excel المحاسبي', enName: 'Excel for Accountants', color: '#047857', items: [
    { icon: 'Σ', arTitle: 'الجمع الشرطي والتلقائي', enTitle: 'AutoSum & SUMIFS', usage: 'تجميع قيود حساب أو مركز تكلفة خلال فترة محددة.', example: '=SUMIFS(Amounts, Accounts, "4010")' },
    { icon: '🔍', arTitle: 'البحث والمطابقة الحديثة', enTitle: 'XLOOKUP / VLOOKUP', usage: 'جلب اسم الحساب أو سعر الصنف من الدليل تلقائياً.', example: '=XLOOKUP(A2, Code, Name, "غير موجود")' },
    { icon: '📊', arTitle: 'الجداول المحورية', enTitle: 'Pivot Tables', usage: 'تلخيص آلاف القيود واستخراج ميزان المراجعة في ثوانٍ.', example: 'Insert -> PivotTable -> Rows: Account' },
    { icon: '💰', arTitle: 'دوال التقييم والتمويل', enTitle: 'NPV, IRR & PMT', usage: 'حساب القيمة الحالية الصافية والعائد الداخلي والأقساط.', example: '=PMT(10%/12, 36, -50000)' }
  ]},
  { id: 'word', arName: 'دليل Word للتقارير المالية', enName: 'Word Financial Reports', color: '#0369a1', items: [
    { icon: '📑', arTitle: 'أنماط العناوين والفهرس', enTitle: 'Styles & Table of Contents', usage: 'تنظيم القوائم المالية وتوليد الفهرس آلياً.', example: 'References -> Table of Contents' },
    { icon: '✉️', arTitle: 'دمج المراسلات للكشوفات', enTitle: 'Mail Merge', usage: 'إصدار مئات مصادقات العملاء والموردين من Excel.', example: 'Mailings -> Start Mail Merge' },
    { icon: '🔒', arTitle: 'تتبع المراجعة والحماية', enTitle: 'Track Changes & Restrict', usage: 'تتبع تعديلات المراجع وقفل التقرير بكلمة مرور.', example: 'Review -> Track Changes' }
  ]},
  { id: 'ppt', arName: 'دليل PowerPoint للعروض الإدارية', enName: 'PowerPoint Executive Decks', color: '#b45309', items: [
    { icon: '🎨', arTitle: 'الشريحة الرئيسية', enTitle: 'Slide Master', usage: 'توحيد شعار الشركة وألوانها في كافة الشرائح.', example: 'View -> Slide Master' },
    { icon: '📈', arTitle: 'الرسوم البيانية المالية', enTitle: 'Financial & Waterfall Charts', usage: 'عرض تطور الإيرادات وصافي الربح بصرياً للإدارة.', example: 'Insert -> Chart -> Waterfall' }
  ]},
  { id: 'access', arName: 'دليل Access لقواعد البيانات', enName: 'Access Accounting DB', color: '#be123c', items: [
    { icon: '🗄️', arTitle: 'تصميم الجداول والعملة', enTitle: 'Table Design & Currency', usage: 'بناء جداول الحسابات والقيود بنوع العملة الدقيق.', example: 'Primary Key: AccountCode' },
    { icon: '🔗', arTitle: 'العلاقات والتكامل المرجعي', enTitle: 'Relationships (1-to-Many)', usage: 'منع حذف أي حساب مرتبط بقيود مسجلة.', example: 'Enforce Referential Integrity' }
  ]},
  { id: 'data', arName: 'دليل تحليل البيانات المالية', enName: 'Financial Data Analysis', color: '#7e22ce', items: [
    { icon: '🧹', arTitle: 'تنظيف ودمج البيانات', enTitle: 'Power Query (ETL)', usage: 'استيراد كشوف البنوك والفروع وتنظيفها آلياً.', example: 'Data -> Get Data -> Transform' },
    { icon: '🎯', arTitle: 'تحليل باريتو 80/20', enTitle: 'Pareto 80/20 Analysis', usage: 'تحديد أهم 20% من العملاء أو الأصناف المحققة للربح.', example: 'Cumulative % of Total Profit' }
  ]}
];