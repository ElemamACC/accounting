import { createSquircleIcon, UI_ICONS } from '../components/iconBadges.js';
import { filterStandardsByActivity, type BusinessActivity, type StandardSummary } from '../../domain/standardsFilter.js';
import type { Lang } from '../../domain/types.js';
import './learning-extras.css';

type LearningTab = 'standards' | 'principles' | 'exercises' | 'radar';
type Localized = { ar: string; en: string };

const TABS: { id: LearningTab; ar: string; en: string }[] = [
  { id: 'standards', ar: 'المعايير', en: 'Standards' },
  { id: 'principles', ar: 'المبادئ والفروض', en: 'Principles and assumptions' },
  { id: 'exercises', ar: 'تمارين محلولة', en: 'Solved exercises' },
  { id: 'radar', ar: 'رادار التعديلات', en: 'Standards radar' }
];
const ACTIVITY_LABELS: Record<BusinessActivity | 'all', Localized> = {
  all: { ar: 'كل الأنشطة', en: 'All activities' },
  commercial: { ar: 'تجاري', en: 'Commercial' },
  manufacturing: { ar: 'صناعي', en: 'Manufacturing' },
  service: { ar: 'خدمي', en: 'Service' },
  construction: { ar: 'مقاولات', en: 'Construction' },
  technology: { ar: 'تقنية', en: 'Technology' }
};
const FILES: Record<LearningTab, string> = {
  standards: './library/standards.json',
  principles: './library/principles.json',
  exercises: './library/exercises.json',
  radar: './library/standards-radar.json'
};

export function renderLearningExtrasView(lang: Lang, onBack: () => void): HTMLElement {
  const ar = lang === 'ar';
  const root = document.createElement('main');
  root.className = 'card';
  const title = document.createElement('h2');
  title.textContent = ar ? 'الأكاديمية والمعايير' : 'Academy and standards';
  const back = document.createElement('button');
  back.type = 'button';
  back.className = 'btn';
  back.textContent = ar ? 'العودة للمكتبة' : 'Back to library';
  back.onclick = onBack;
  const tabs = document.createElement('nav');
  tabs.setAttribute('aria-label', ar ? 'أقسام الأكاديمية' : 'Academy sections');
  const host = document.createElement('section');
  host.setAttribute('aria-live', 'polite');
  async function load(tab: LearningTab): Promise<void> {
    for (const button of Array.from(tabs.querySelectorAll<HTMLButtonElement>('button'))) {
      button.classList.toggle('btn-primary', button.dataset.learningTab === tab);
    }
    host.replaceChildren();
    const loading = document.createElement('p');
    loading.textContent = ar ? 'جارٍ تحميل المحتوى...' : 'Loading content...';
    host.appendChild(loading);
    try {
      const response = await fetch(FILES[tab]);
      if (!response.ok) throw new Error('Content unavailable.');
      const data: unknown = await response.json();
      host.replaceChildren();
      if (tab === 'standards') renderStandards(data, host);
      else if (tab === 'principles') renderPrinciples(data, host);
      else if (tab === 'exercises') renderExercises(data, host);
      else renderRadar(data, host);
    } catch {
      host.replaceChildren();
      const message = document.createElement('p');
      message.setAttribute('role', 'alert');
      message.textContent = ar ? 'تعذر تحميل هذا القسم.' : 'This section could not be loaded.';
      host.appendChild(message);
    }
  }

  function renderStandards(raw: unknown, target: HTMLElement): void {
    if (!isRecord(raw) || !Array.isArray(raw.standards)) throw new Error('Invalid standards content.');
    const standards = raw.standards as StandardSummary[];
    const select = document.createElement('select');
    select.setAttribute('aria-label', ar ? 'تصفية حسب النشاط' : 'Filter by activity');
    for (const [id, label] of Object.entries(ACTIVITY_LABELS)) {
      const option = document.createElement('option');
      option.value = id;
      option.textContent = label[lang];
      select.appendChild(option);
    }
    const list = document.createElement('div');
    list.className = 'bento-cards';
    function render(): void {
      list.replaceChildren();
      const filtered = filterStandardsByActivity(standards, select.value as BusinessActivity | 'all');
      for (const standard of filtered) {
        const card = document.createElement('details');
        card.className = 'standard-card';
        const summary = document.createElement('summary');
        summary.textContent = `${standard.standard} — ${standard.title[lang]}`;
        const partLabels: Record<keyof StandardSummary['fourParts'], Localized> = {
          objective: { ar: 'الهدف', en: 'Objective' },
          recognition: { ar: 'الاعتراف والقياس', en: 'Recognition and measurement' },
          presentation: { ar: 'العرض والإفصاح', en: 'Presentation and disclosure' },
          judgements: { ar: 'أحكام تطبيقية', en: 'Practical considerations' }
        };
        card.appendChild(summary);
        for (const part of Object.keys(partLabels) as (keyof StandardSummary['fourParts'])[]) {
          const section = document.createElement('section');
          const heading = document.createElement('h4');
          heading.textContent = partLabels[part][lang];
          const content = document.createElement('p');
          content.textContent = standard.fourParts[part][lang];
          section.append(heading, content);
          card.appendChild(section);
        }
        const comparison = document.createElement('p');
        comparison.textContent = `${ar ? 'مقارنة عامة مع US GAAP' : 'High-level US GAAP comparison'}: ${standard.usGaapComparison?.[lang] ?? ''}`;
        const caution = document.createElement('small');
        caution.textContent = ar
          ? 'مقارنة تعليمية عامة وليست بديلاً عن النصوص الرسمية؛ قد تختلف التفاصيل والنطاق.'
          : 'Educational overview only, not a substitute for authoritative texts; details and scope may differ.';
        card.append(comparison, caution);
        list.appendChild(card);
      }
    }
    select.onchange = render;
    target.append(select, list);
    render();
  }

  function renderPrinciples(raw: unknown, target: HTMLElement): void {
    if (!isRecord(raw) || !Array.isArray(raw.principles)) throw new Error('Invalid principles content.');
    const grid = document.createElement('div');
    grid.className = 'bento-cards';
    for (const item of raw.principles as { title: Localized; explanation: Localized }[]) {
      const card = document.createElement('article');
      card.className = 'standard-card';
      const heading = document.createElement('h3');
      heading.textContent = item.title[lang];
      const explanation = document.createElement('p');
      explanation.textContent = item.explanation[lang];
      card.append(heading, explanation);
      grid.appendChild(card);
    }
    target.appendChild(grid);
  }

  function renderExercises(raw: unknown, target: HTMLElement): void {
    if (!isRecord(raw) || !Array.isArray(raw.exercises)) throw new Error('Invalid exercise content.');
    const grid = document.createElement('div');
    grid.className = 'bento-cards';
    for (const item of raw.exercises as { id: string; topic: string; prompt: Localized; solution: Localized }[]) {
      const details = document.createElement('details');
      details.className = 'standard-card';
      const summary = document.createElement('summary');
      summary.textContent = `${item.topic} — ${item.prompt[lang]}`;
      const solution = document.createElement('p');
      solution.textContent = item.solution[lang];
      details.append(summary, solution);
      grid.appendChild(details);
    }
    target.appendChild(grid);
  }

  function renderRadar(raw: unknown, target: HTMLElement): void {
    if (!isRecord(raw) || !Array.isArray(raw.updates)) throw new Error('Invalid radar content.');
    if (typeof raw.note === 'object' && raw.note !== null) {
      const notice = document.createElement('p');
      notice.textContent = (raw.note as Localized)[lang];
      target.appendChild(notice);
    }
    const grid = document.createElement('div');
    grid.className = 'bento-cards';
    for (const item of raw.updates as { name: Localized; effectiveDate: string; sourceUrl: string; note: Localized }[]) {
      const card = document.createElement('article');
      card.className = 'standard-card';
      const heading = document.createElement('h3');
      heading.textContent = `🆕 ${ar ? 'محدّث' : 'Updated'} — ${item.name[lang]}`;
      const effective = document.createElement('p');
      effective.textContent = `${ar ? 'تاريخ السريان' : 'Effective date'}: ${item.effectiveDate}`;
      const note = document.createElement('p');
      note.textContent = item.note[lang];
      const source = document.createElement('a');
      source.href = item.sourceUrl;
      source.target = '_blank';
      source.rel = 'noopener noreferrer';
      source.textContent = ar ? 'المصدر الرسمي' : 'Official source';
      card.append(heading, effective, note, source);
      grid.appendChild(card);
    }
    target.appendChild(grid);
  }

  for (const tab of TABS) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn';
    button.dataset.learningTab = tab.id;
    button.classList.add("icon-pill-btn");button.append(createSquircleIcon(tab.id==="standards"?UI_ICONS.shield:tab.id==="principles"?UI_ICONS.scale:tab.id==="exercises"?UI_ICONS.check:UI_ICONS.sparkle,tab.id==="standards"?"teal":tab.id==="principles"?"indigo":tab.id==="exercises"?"emerald":"amber",24),document.createTextNode(tab[lang]));
    button.onclick = () => void load(tab.id);
    tabs.appendChild(button);
  }
  root.append(title, back, tabs, host);
  void load('standards');
  return root;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

