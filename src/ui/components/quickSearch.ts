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
  | 'about';

const SEARCHABLE_VIEWS: {
  view: QuickSearchRoute;
  ar: string;
  en: string;
}[] = [
  { view: 'dashboard', ar: 'التدريب', en: 'Training' },
  { view: 'reference', ar: 'الأكاديمية', en: 'Academy' },
  { view: 'erp', ar: 'الأدوات', en: 'Tools' },
  { view: 'readiness', ar: 'مساري', en: 'My Path' },
  { view: 'library', ar: 'المكتبة المرجعية', en: 'Reference library' },
  { view: 'sectors', ar: 'حالات القطاعات', en: 'Sector cases' },
  { view: 'feasibility', ar: 'مختبر الجدوى', en: 'Feasibility lab' },
  { view: 'packages', ar: 'الحزم والتحديثات', en: 'Packages and updates' },
  { view: 'about', ar: 'تحميل التطبيق', en: 'Install the app' }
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
    const match = SEARCHABLE_VIEWS.find((item) => item[lang] === input.value);
    if (match) onNavigate(match.view);
  };
}
