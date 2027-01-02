import { safeHtml } from '../safeHtml.js';
import { createSquircleIcon, UI_ICONS, type BadgeTone } from '../components/iconBadges.js';
import '../print.css';
import { createSpeechController } from '../speech.js';
import { toCsvUtf8Bom } from '../../domain/treasury.js';
import {
  downloadLibraryForOffline,
  OFFLINE_JSON_FILES
} from '../../storage/libraryStore.js';
import type { Lang } from '../../domain/types.js';
import { VIEW_REGISTRY } from '../viewRegistry.js';

type LibraryTab =
  | 'glossary'
  | 'references'
  | 'summaries'
  | 'guides'
  | 'chart'
  | 'cheats'
  | 'excel'
  | 'workspaces'
  | 'roadmap'
  | 'academyExtras'
  | 'dataLab'
  | 'careerTools';

interface GlossaryTerm {
  id: string;
  term: { ar: string; en: string };
  specialty: string;
  phoneticAr: string;
  definition?: { ar: string; en: string };
}

const FILES: Partial<Record<LibraryTab, string>> = {
  glossary: './library/glossary.json',
  references: './library/references.json',
  summaries: './library/summaries.json',
  guides: './library/sector-guides.json',
  chart: './library/chart-encyclopedia.json',
  cheats: './library/cheat-sheets.json',
  excel: './library/excel-formulas.json'
};

const speech = createSpeechController();

export function renderLibraryView(lang: Lang, onBack: () => void): HTMLElement {
  const ar = lang === 'ar';
  const container = document.createElement('main');
  container.className = 'container';
  const heading = document.createElement('h2');
  heading.textContent = ar ? 'المكتبة المحاسبية' : 'Accounting library';
  const back = document.createElement('button');
  back.className = 'btn';
  back.style.minHeight = '44px';
  back.textContent = ar ? 'العودة للأكاديمية' : 'Back to academy';
  back.onclick = onBack;
  const tabs = document.createElement('nav');
  tabs.setAttribute('aria-label', ar ? 'أقسام المكتبة' : 'Library sections');
  tabs.style.display = 'flex';
  tabs.style.flexWrap = 'wrap';
  tabs.style.gap = '0.5rem';
  const host = document.createElement('section');
  const tabLabels: { id: LibraryTab; ar: string; en: string; icon: string; tone: BadgeTone }[] = [
    { id: 'glossary', ar: 'القاموس', en: 'Glossary', icon: UI_ICONS.academy, tone: 'teal' },
    { id: 'references', ar: 'مراجع رسمية', en: 'Official references', icon: UI_ICONS.summaries, tone: 'sky' },
    { id: 'summaries', ar: 'ملخصات المعايير', en: 'Standard summaries', icon: UI_ICONS.summaries, tone: 'indigo' },
    { id: 'guides', ar: 'أدلة الأنشطة', en: 'Activity guides', icon: UI_ICONS.commercial, tone: 'amber' },
    { id: 'chart', ar: 'موسوعة الحسابات', en: 'Chart encyclopedia', icon: UI_ICONS.calc, tone: 'emerald' },
    { id: 'cheats', ar: 'المراجعة السريعة', en: 'Quick review sheets', icon: UI_ICONS.sparkle, tone: 'rose' },
    { id: 'excel', ar: 'معادلات Excel', en: 'Excel formulas', icon: UI_ICONS.calc, tone: 'emerald' },
    { id: 'workspaces', ar: 'مساحات العمل', en: 'Workspaces', icon: UI_ICONS.service, tone: 'slate' },
    { id: 'roadmap', ar: 'خريطة الطريق', en: 'Roadmap', icon: UI_ICONS.customs, tone: 'violet' },
    { id: 'academyExtras', ar: 'الأكاديمية التفاعلية', en: 'Interactive academy', icon: UI_ICONS.academy, tone: 'teal' },
    { id: 'dataLab', ar: 'تحليل البيانات', en: 'Data analysis', icon: UI_ICONS.calc, tone: 'sky' },
    { id: 'careerTools', ar: 'الذكاء الاصطناعي', en: 'Applied AI', icon: UI_ICONS.career, tone: 'violet' }
  ];
  const requestedTab = localStorage.getItem('elemamacc-library-tab');
  let activeTab: LibraryTab = tabLabels.some((tab) => tab.id === requestedTab)
    ? requestedTab as LibraryTab
    : 'glossary';
  if (requestedTab) localStorage.removeItem('elemamacc-library-tab');

  async function loadTab(tab: LibraryTab): Promise<void> {
    activeTab = tab;
    for (const button of Array.from(tabs.querySelectorAll('button'))) {
      button.classList.toggle('btn-primary', button.dataset.libraryTab === tab);
      button.setAttribute('aria-current', button.dataset.libraryTab === tab ? 'page' : 'false');
    }
    host.replaceChildren();
    if (tab === 'workspaces') {
      try {
        const view = await VIEW_REGISTRY.workspace();
        host.replaceChildren(await view.renderWorkspaceView(lang, () => void loadTab('glossary')));
      } catch {
        host.textContent = ar ? 'تعذر فتح مساحات العمل.' : 'Workspaces could not be opened.';
      }
      return;
    }
    if (tab === 'careerTools') {
      try {
        const view = await import('./aiGuideView.js'); host.replaceChildren(await view.renderAIGuideView(lang));
      } catch {
        host.textContent = ar ? 'تعذر فتح أدوات السيرة والمهارات.' : 'Career tools could not be opened.';
      }
      return;
    }
    if (tab === 'dataLab') {
      try {
        const view = await VIEW_REGISTRY.dataLab();
        host.replaceChildren(await view.renderDataLabView(lang, () => void loadTab('glossary')));
      } catch {
        host.textContent = ar ? 'تعذر فتح تحليل البيانات.' : 'The data analysis tools could not be opened.';
      }
      return;
    }
    if (tab === 'academyExtras') {
      try {
        const view = await VIEW_REGISTRY.academyExtras();
        host.replaceChildren(view.renderLearningExtrasView(lang, () => void loadTab('glossary')));
      } catch {
        host.textContent = ar ? 'تعذر فتح الأكاديمية.' : 'The academy could not be opened.';
      }
      return;
    }
    if (tab === 'roadmap') {
      try {
        const view = await VIEW_REGISTRY.roadmap();
        host.replaceChildren(view.renderRoadmapView(lang, () => void loadTab('glossary')));
      } catch {
        host.textContent = ar ? 'تعذر فتح خريطة الطريق.' : 'The roadmap could not be opened.';
      }
      return;
    }
    const loading = document.createElement('p');
    loading.textContent = ar ? 'جاري تحميل المحتوى عند الطلب...' : 'Loading requested content...';
    host.appendChild(loading);
    try {
      const path = FILES[tab];
      if (!path) throw new Error('Library section is unavailable.');
      const response = await fetch(path);
      if (!response.ok) {
        throw new Error(`Failed to load ${tab} (${response.status}).`);
      }
      const data: unknown = await response.json();
      host.replaceChildren();
      if (tab === 'glossary') renderGlossary(data, host);
      else if (tab === 'references') renderReferences(data, host);
      else if (tab === 'summaries') renderSummaries(data, host);
      else if (tab === 'guides') renderGuides(data, host);
      else if (tab === 'chart') renderChart(data, host);
      else if (tab === 'cheats') renderCheatSheets(data, host);
      else renderExcelFormulas(data, host);
    } catch (error) {
      host.replaceChildren();
      const message = document.createElement('p');
      message.setAttribute('role', 'alert');
      message.textContent =
        error instanceof Error ? error.message : 'Unable to load requested content.';
      host.appendChild(message);
    }
  }

  function renderGlossary(raw: unknown, target: HTMLElement): void {
    const data = raw as {
      disclaimer: { ar: string; en: string };
      terms: GlossaryTerm[];
    };
    const card = document.createElement('div');
    card.className = 'card';
    const disclaimer = document.createElement('p');
    disclaimer.textContent = data.disclaimer[lang];
    const search = document.createElement('input');
    search.type = 'search';
    search.placeholder = ar ? 'ابحث عن مصطلح بالعربية أو الإنجليزية' : 'Search Arabic or English terms';
    search.setAttribute('aria-label', search.placeholder);
    search.style.minHeight = '44px';
    const count = document.createElement('p');
    count.setAttribute('aria-live', 'polite');
    const list = document.createElement('div');
    const canSpeak = speech.isSupported();
    function renderTerms(): void {
      const query = search.value.trim().toLocaleLowerCase();
      const filtered = data.terms.filter(
        (term) =>
          term.term.ar.toLocaleLowerCase().includes(query) ||
          term.term.en.toLocaleLowerCase().includes(query) ||
          term.specialty.toLocaleLowerCase().includes(query)
      );
      count.textContent = `${filtered.length} / ${data.terms.length} ${ar ? 'مصطلح' : 'terms'}`;
      list.replaceChildren();
      for (const term of filtered) {
        const details = document.createElement('details');
        const summary = document.createElement('summary');
        summary.textContent = `${term.term[lang]} — ${term.term[lang === 'ar' ? 'en' : 'ar']}`;
        const definition = document.createElement('p');
        definition.textContent =
          term.definition?.[lang] ??
          (ar
            ? `التخصص: ${term.specialty}. النطق التقريبي: ${term.phoneticAr}.`
            : `Specialty: ${term.specialty}. Arabic phonetic: ${term.phoneticAr}.`);
        const phonetic = document.createElement('p');
        phonetic.textContent = `${ar ? 'النطق التقريبي' : 'Arabic phonetic'}: ${term.phoneticAr}`;
        details.append(summary, definition, phonetic);
        if (canSpeak) {
          const speak = document.createElement('button');
          speak.className = 'btn';
          speak.style.minHeight = '44px';
          speak.textContent = ar ? 'استمع' : 'Listen';
          speak.onclick = () => speech.speakEnglish(term.term.en);
          details.appendChild(speak);
        }
        list.appendChild(details);
      }
    }
    search.oninput = renderTerms;
    const exportButton = document.createElement('button');
    exportButton.className = 'btn';
    exportButton.style.minHeight = '44px';
    exportButton.textContent = ar ? 'تصدير القاموس CSV' : 'Export glossary CSV';
    exportButton.onclick = () => {
      const rows = [
        ['English term', 'Arabic term', 'Specialty', 'Phonetic Arabic'],
        ...data.terms.map((term) => [
          term.term.en,
          term.term.ar,
          term.specialty,
          term.phoneticAr
        ])
      ];
      const blob = new Blob([toCsvUtf8Bom(rows)], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'accounting-glossary.csv';
      anchor.click();
      URL.revokeObjectURL(url);
    };
    card.append(disclaimer, search, count, exportButton, list);
    target.appendChild(card);
    renderTerms();
  }

  function renderReferences(raw: unknown, target: HTMLElement): void {
    const data = raw as {
      verificationNote: { ar: string; en: string };
      references: { id: string; name: { ar: string; en: string }; url: string; checkedAt: string; status: string; note?: { ar: string; en: string } }[];
    };
    const card = document.createElement('div');
    card.className = 'card';
    const note = document.createElement('p');
    note.textContent = data.verificationNote[lang];
    card.appendChild(note);
    for (const reference of data.references) {
      const item = document.createElement('p');
      const link = document.createElement('a');
      link.href = reference.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = reference.name[lang];
      const metadata = document.createElement('small');
      metadata.textContent = ` — ${reference.checkedAt}: ${reference.status}`;
      item.append(link, metadata);
      if (reference.note) {
        const details = document.createElement('span');
        details.textContent = ` (${reference.note[lang]})`;
        item.appendChild(details);
      }
      card.appendChild(item);
    }
    target.appendChild(card);
  }

  function renderSummaries(raw: unknown, target: HTMLElement): void {
    const data = raw as {
      disclaimer: { ar: string; en: string };
      summaries: { id: string; name: { ar: string; en: string }; standard: string; effectiveFrom: string; summary: { ar: string; en: string }; sourceUrl: string }[];
    };
    const card = document.createElement('div');
    card.className = 'card';
    const disclaimer = document.createElement('p');
    disclaimer.textContent = data.disclaimer[lang];
    card.appendChild(disclaimer);
    for (const summary of data.summaries) {
      const details = document.createElement('details');
      const title = document.createElement('summary');
      title.textContent = `${summary.standard}: ${summary.name[lang]}`;
      const effective = document.createElement('p');
      effective.textContent = `${ar ? 'يسري من' : 'Effective from'}: ${summary.effectiveFrom}`;
      const text = document.createElement('p');
      text.textContent = summary.summary[lang];
      const source = document.createElement('a');
      source.href = summary.sourceUrl;
      source.target = '_blank';
      source.rel = 'noopener noreferrer';
      source.textContent = ar ? 'مصدر رسمي' : 'Official source';
      details.append(title, effective, text, source);
      card.appendChild(details);
    }
    target.appendChild(card);
  }

  function renderGuides(raw: unknown, target: HTMLElement): void {
    const data = raw as {
      disclaimer: { ar: string; en: string };
      foundations: { title: { ar: string; en: string }; principles: { ar: string[]; en: string[] }; cycle: { ar: string[]; en: string[] } };
      departments: { title: { ar: string; en: string }; principles: { ar: string; en: string }; entries: { ar: string; en: string }; kpis: { ar: string[]; en: string[] } }[];
      sectors: { title: { ar: string; en: string }; principles: { ar: string; en: string }; entries: { ar: string; en: string }; kpis: { ar: string[]; en: string[] } }[];
    };
    const card = document.createElement('div');
    card.className = 'card';
    const disclaimer = document.createElement('p');
    disclaimer.textContent = data.disclaimer[lang];
    card.appendChild(disclaimer);
    const foundation = document.createElement('details');
    const foundationTitle = document.createElement('summary');
    foundationTitle.textContent = data.foundations.title[lang];
    foundation.appendChild(foundationTitle);
    for (const text of [...data.foundations.principles[lang], ...data.foundations.cycle[lang]]) {
      const p = document.createElement('p');
      p.textContent = text;
      foundation.appendChild(p);
    }
    card.appendChild(foundation);
    for (const [sectionTitle, items] of [
      [ar ? 'الأقسام المحاسبية' : 'Accounting departments', data.departments],
      [ar ? 'الأنشطة القطاعية' : 'Industry sectors', data.sectors]
    ] as const) {
      const h3 = document.createElement('h3');
      h3.textContent = sectionTitle;
      card.appendChild(h3);
      for (const item of items) {
        const details = document.createElement('details');
        const title = document.createElement('summary');
        title.textContent = item.title[lang];
        const principles = document.createElement('p');
        principles.textContent = item.principles[lang];
        const entry = document.createElement('p');
        entry.textContent = item.entries[lang];
        const kpis = document.createElement('p');
        kpis.textContent = `${ar ? 'مؤشرات' : 'KPIs'}: ${item.kpis[lang].join(' • ')}`;
        details.append(title, principles, entry, kpis);
        card.appendChild(details);
      }
    }
    target.appendChild(card);
  }

  function renderCheatSheets(raw: unknown, target: HTMLElement): void {
    const data = raw as {
      disclaimer: { ar: string; en: string };
      sheets: {
        kind: string;
        title: { ar: string; en: string };
        sections: { title: { ar: string; en: string }; items: { ar: string[]; en: string[] } }[];
      }[];
    };
    const card = document.createElement('div');
    card.className = 'card';
    const disclaimer = document.createElement('p');
    disclaimer.textContent = data.disclaimer[lang];
    const print = document.createElement('button');
    print.className = 'btn';
    print.style.minHeight = '44px';
    print.textContent = ar ? 'طباعة أوراق المراجعة' : 'Print review sheets';
    print.onclick = () => window.print();
    card.append(disclaimer, print);
    for (const sheet of data.sheets) {
      const details = document.createElement('details');
      const title = document.createElement('summary');
      title.textContent = sheet.title[lang];
      details.appendChild(title);
      for (const section of sheet.sections) {
        const heading = document.createElement('h4');
        heading.textContent = section.title[lang];
        const list = document.createElement('ul');
        for (const text of section.items[lang]) {
          const item = document.createElement('li');
          item.textContent = text;
          list.appendChild(item);
        }
        details.append(heading, list);
      }
      card.appendChild(details);
    }
    target.appendChild(card);
  }

  function renderExcelFormulas(raw: unknown, target: HTMLElement): void {
    const data = raw as {
      disclaimer: { ar: string; en: string };
      formulas: { name: string; purpose: { ar: string; en: string }; formula: string; example: { ar: string; en: string } }[];
      practiceCsv: { filename: string; columns: string[]; rows: string[][] };
    };
    const card = document.createElement('div');
    card.className = 'card';
    const disclaimer = document.createElement('p');
    disclaimer.textContent = data.disclaimer[lang];
    const exportButton = document.createElement('button');
    exportButton.className = 'btn';
    exportButton.style.minHeight = '44px';
    exportButton.textContent = ar ? 'تنزيل ملف CSV للتمرين' : 'Download practice CSV';
    exportButton.onclick = () => {
      const csv = toCsvUtf8Bom([data.practiceCsv.columns, ...data.practiceCsv.rows]);
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = data.practiceCsv.filename;
      anchor.click();
      URL.revokeObjectURL(url);
    };
    card.append(disclaimer, exportButton);
    for (const formula of data.formulas) {
      const details = document.createElement('details');
      const title = document.createElement('summary');
      title.textContent = formula.name;
      const purpose = document.createElement('p');
      purpose.textContent = formula.purpose[lang];
      const code = document.createElement('code');
      code.textContent = formula.formula;
      const example = document.createElement('p');
      example.textContent = formula.example[lang];
      details.append(title, purpose, code, example);
      card.appendChild(details);
    }
    target.appendChild(card);
  }

  function renderChart(raw: unknown, target: HTMLElement): void {
    const data = raw as {
      disclaimer: { ar: string; en: string };
      categories: { id: string; name: { ar: string; en: string }; items: { name: { ar: string; en: string }; nature: { ar: string; en: string }; statement: { ar: string; en: string }; entry: { ar: string; en: string } }[] }[];
    };
    const card = document.createElement('div');
    card.className = 'card';
    const disclaimer = document.createElement('p');
    disclaimer.textContent = data.disclaimer[lang];
    card.appendChild(disclaimer);
    const search = document.createElement('input');
    search.type = 'search';
    search.placeholder = ar ? 'ابحث في بنود الحسابات' : 'Search account items';
    search.setAttribute('aria-label', search.placeholder);
    search.style.minHeight = '44px';
    const list = document.createElement('div');
    function renderItems(): void {
      const query = search.value.trim().toLocaleLowerCase();
      list.replaceChildren();
      for (const category of data.categories) {
        const filtered = category.items.filter((item) =>
          `${item.name.ar} ${item.name.en}`.toLocaleLowerCase().includes(query)
        );
        if (filtered.length === 0) continue;
        const h3 = document.createElement('h3');
        h3.textContent = category.name[lang];
        list.appendChild(h3);
        for (const item of filtered) {
          const details = document.createElement('details');
          const summary = document.createElement('summary');
          summary.textContent = item.name[lang];
          const nature = document.createElement('p');
          nature.textContent = `${ar ? 'الطبيعة' : 'Normal balance'}: ${item.nature[lang]}`;
          const statement = document.createElement('p');
          statement.textContent = `${ar ? 'موقع القوائم' : 'Statement presentation'}: ${item.statement[lang]}`;
          const entry = document.createElement('p');
          entry.textContent = `${ar ? 'مثال قيد' : 'Journal example'}: ${item.entry[lang]}`;
          details.append(summary, nature, statement, entry);
          list.appendChild(details);
        }
      }
    }
    search.oninput = renderItems;
    card.append(search, list);
    target.appendChild(card);
    renderItems();
  }

  for (const label of tabLabels) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn';
    button.style.minHeight = '44px';
    button.dataset.libraryTab = label.id;
    button.classList.add("icon-pill-btn");button.append(createSquircleIcon(label.icon,label.tone,24),document.createTextNode(label[lang]));
    button.onclick = () => void loadTab(label.id);
    tabs.appendChild(button);
  }

  const offline = document.createElement('button');
  offline.type = 'button';
  offline.className = 'btn';
  offline.style.minHeight = '44px';
  offline.textContent = ar ? 'تنزيل كل المحتوى والمشاريع للعمل دون اتصال' : 'Download all content and projects for offline use';
  const progress = document.createElement('progress');
  progress.max = OFFLINE_JSON_FILES.length;
  progress.value = 0;
  progress.hidden = true;
  progress.setAttribute('aria-label', ar ? 'تقدم التنزيل' : 'Download progress');
  const downloadStatus = document.createElement('p');
  downloadStatus.setAttribute('role', 'status');
  offline.onclick = async () => {
    offline.disabled = true;
    progress.value = 0;
    progress.hidden = false;
    downloadStatus.textContent = ar ? 'جارٍ تنزيل المحتوى والمشاريع...' : 'Downloading content and projects...';
    try {
      await downloadLibraryForOffline(document.baseURI, globalThis.fetch, undefined, (state) => {
        progress.max = state.total;
        progress.value = state.completed;
        downloadStatus.textContent = ar
          ? `تم تنزيل ${state.completed} من ${state.total}`
          : `Downloaded ${state.completed} of ${state.total}`;
      });
      downloadStatus.textContent = ar
        ? 'اكتمل تنزيل المحتوى والمشاريع للعمل دون اتصال.'
        : 'All content and projects are ready for offline use.';
    } catch (error) {
      downloadStatus.textContent =
        error instanceof Error ? error.message : 'Offline library download failed.';
    } finally {
      offline.disabled = false;
    }
  };
  const navRow = document.createElement('div');
  navRow.style.cssText = 'display:flex;flex-wrap:wrap;gap:0.5rem;margin-bottom:0.75rem;';
  const homeBtn = document.createElement('button');
  homeBtn.type = 'button';
  homeBtn.className = 'btn btn-primary';
  homeBtn.style.minHeight = '44px';
  homeBtn.textContent = ar ? '→ العودة للرئيسية' : '← Back to Home';
  homeBtn.onclick = () => { window.location.hash = '#dashboard'; };
  navRow.append(back, homeBtn);
  const dlBox = document.createElement('div');
  dlBox.className = 'doc-box';
  dlBox.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:0.5rem;margin:0.5rem 0 1rem;padding:0.65rem;';
  const singleSel = document.createElement('select');
  singleSel.style.cssText = 'width:auto;min-width:210px;min-height:44px;flex:1;';
  singleSel.setAttribute('aria-label', ar ? 'اختر مادة علمية للتحميل المنفرد' : 'Select single material to download');
  const singleItems: [string, string, string][] = [
    ['./library/glossary.json', 'القاموس المحاسبي (60+ مصطلح)', 'Accounting Glossary'],
    ['./library/standards.json', 'المعايير الدولية IFRS / IAS', 'IFRS / IAS Standards'],
    ['./library/summaries.json', 'ملخصات المعايير المختصرة', 'Standard Summaries'],
    ['./library/chart-encyclopedia.json', 'موسوعة دليل الحسابات', 'Chart Encyclopedia'],
    ['./library/excel-formulas.json', 'معادلات Excel المحاسبية', 'Excel Formulas'],
    ['./library/cheat-sheets.json', 'بطاقات المراجعة السريعة', 'Quick Cheat Sheets'],
    ['./content/project-construction-01.json', 'حالات قطاع المقاولات', 'Construction Sector Cases'],
    ['./content/project-customs-01.json', 'حالات التخليص الجمركي', 'Customs Clearance Cases'],
    ['./content/project-concrete-01.json', 'حالات الخرسانة الجاهزة', 'Ready-Mix Concrete Cases'],
    ['./content/project-restaurant-01.json', 'حالات قطاع المطاعم', 'Restaurant Sector Cases'],
    ['./content/project-hotel-01.json', 'حالات قطاع الفنادق', 'Hotel Sector Cases'],
    ['./content/project-healthcare-01.json', 'حالات قطاع المستشفيات', 'Healthcare Sector Cases'],['./content/project-ecommerce-01.json', 'دورة التجارة الإلكترونية وبوابات الدفع', 'E-Commerce & Gateways Cycle'],['./content/project-realestate-01.json', 'دورة التطوير العقاري (IFRS 15 & IAS 40)', 'Real Estate Development Cycle'],['./content/project-agriculture-01.json', 'دورة الزراعة والأصول البيولوجية (IAS 41)', 'Agriculture & Biological Assets Cycle']
  ];
  for (const [path, nameAr, nameEn] of singleItems) {
    const opt = document.createElement('option');
    opt.value = path;
    opt.textContent = ar ? nameAr : nameEn;
    singleSel.appendChild(opt);
  }
  const singleBtn = document.createElement('button');
  singleBtn.type = 'button';
  singleBtn.className = 'btn btn-primary';
  singleBtn.style.minHeight = '44px';
  singleBtn.textContent = ar ? '⬇ تحميل المادة المحددة فقط' : '⬇ Download Selected Only';
  singleBtn.onclick = async () => {
    singleBtn.disabled = true;
    downloadStatus.textContent = ar ? 'جارٍ تحميل المادة المحددة...' : 'Downloading selected material...';
    try {
      const url = new URL(singleSel.value, document.baseURI).toString();
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      await res.clone().json();
      if ('caches' in window) {
        const cache = await caches.open('elemamacc-library-v1');
        await cache.put(url, res);
      }
      downloadStatus.textContent = ar ? '✓ تم حفظ المادة العلمية المختارة للعمل دون اتصال.' : '✓ Selected material saved for offline use.';
    } catch {
      downloadStatus.textContent = ar ? 'تعذر تحميل المادة المحددة.' : 'Failed to download selected material.';
    } finally {
      singleBtn.disabled = false;
    }
  };
  dlBox.append(singleSel, singleBtn, offline);
  const howToLib = document.createElement('div'); howToLib.className = 'feedback-box'; howToLib.innerHTML = safeHtml(ar ? '<strong>🧭 كيف تبدأ في المكتبة المحاسبية:</strong> ① اختر القسم المطلوب (القاموس الناطق، ملخصات المعايير، موسوعة الحسابات، أو معادلات Excel) • ② استخدم البحث الفوري أو زر التحميل للعمل بدون إنترنت.' : '<strong>🧭 How to Start:</strong> ① Pick a section (Audio Glossary, IFRS Summaries, Chart Encyclopedia, or Excel Formulas) • ② Search or download for offline study.'); container.append(navRow, heading, howToLib, dlBox, progress, downloadStatus, tabs, host);
  void loadTab(activeTab);
  return container;
}






