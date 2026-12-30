import type { Lang } from '../../domain/types.js';

type QuickSearchRoute =
  | 'dashboard'
  | 'reference'
  | 'erp'
  | 'readiness'
  | 'library'
  | 'sectors'
  | 'feasibility'
  | 'packages'
  | 'about'
  | 'cv'
  | 'managerial'
  | 'assets'
  | 'toolbox'
  | 'treasury'
  | 'trade'
  | 'audit'
  | 'practice'
  | 'archive' | 'chartLab' | 'officeAcademy';

const SEARCHABLE_VIEWS: {
  view: QuickSearchRoute;
  ar: string;
  en: string;
}[] = [
  { view: 'dashboard', ar: 'التدريب', en: 'Training' },
  { view: 'reference', ar: 'الأكاديمية', en: 'Academy' },
  { view: 'erp', ar: 'الأدوات', en: 'Tools' },
  { view: 'readiness', ar: 'مساري والجاهزية', en: 'My Path & Readiness' },
  { view: 'cv', ar: 'منشئ السيرة الذاتية', en: 'CV Builder' },
  { view: 'library', ar: 'المكتبة المرجعية', en: 'Reference library' },
  { view: 'sectors', ar: 'حالات القطاعات', en: 'Sector cases' },
  { view: 'feasibility', ar: 'مختبر الجدوى', en: 'Feasibility lab' },
  { view: 'managerial', ar: 'المحاسبة الإدارية والتعادل', en: 'Managerial & Break-even' },
  { view: 'assets', ar: 'سجل الأصول الثابتة', en: 'Fixed Assets Register' },
  { view: 'toolbox', ar: 'صندوق الأدوات المالية', en: 'Finance Toolbox' },
  { view: 'treasury', ar: 'الخزينة والتدفقات النقدية', en: 'Treasury & Cash Forecast' },
  { view: 'trade', ar: 'الاعتمادات والرواتب والعملات', en: 'Trade, Payroll & FX' },
  { view: 'audit', ar: 'تحدي التدقيق والرقابة', en: 'Audit & Controls Challenge' },
  { view: 'practice', ar: 'التدريب العملي والمحاكاة', en: 'Practice & Simulations' },
  { view: 'archive', ar: 'مختبر الأرشفة المحاسبية', en: 'Accounting Archive Lab' },
  { view: 'chartLab', ar: 'مختبر شجرة الحسابات وتوجيه البنود', en: 'Chart Builder & Classification Lab' },
  { view: 'officeAcademy', ar: 'أكاديمية الأوفيس وتحليل البيانات', en: 'Office & Data Analysis Academy' },
  { view: 'packages', ar: 'الحزم والتحديثات', en: 'Packages and updates' },
  { view: 'about', ar: 'حول المنصة ودليل التثبيت', en: 'About & Install Guide' }
];

export function initializeQuickSearch(
  input: HTMLInputElement,
  lang: Lang,
  onNavigate: (route: QuickSearchRoute) => void
): void {
  if (input.dataset.quickSearchReady === 'true') return;
  input.dataset.quickSearchReady = 'true';
  const list = document.createElement('datalist');
  list.id = 'header-search-options';
  for (const item of SEARCHABLE_VIEWS) {
    const option = document.createElement('option');
    option.value = item[lang];
    list.appendChild(option);
  }
  input.setAttribute('list', list.id);
  input.insertAdjacentElement('afterend', list);
  input.onchange = () => {
    const q = input.value.trim().toLocaleLowerCase();
    if (!q) return;
    const match =
      SEARCHABLE_VIEWS.find((item) => item[lang].toLocaleLowerCase() === q) ??
      SEARCHABLE_VIEWS.find((item) => item[lang].toLocaleLowerCase().includes(q));
    if (match) {
      onNavigate(match.view);
      input.value = '';
    }
  };
}