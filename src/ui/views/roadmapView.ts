import {
  normalizeRoadmapProgress,
  ROADMAP_STEPS,
  updateRoadmapProgress
} from '../../domain/roadmap.js';
import type { Lang } from '../../domain/types.js';

const STORAGE_KEY = 'elemamacc-accountant-roadmap-v1';
const LABELS: Record<(typeof ROADMAP_STEPS)[number]['id'], { ar: string; en: string }> = {
  foundations: { ar: 'أسس المحاسبة', en: 'Accounting foundations' },
  'source-documents': { ar: 'المستندات والمستندات المؤيدة', en: 'Source documents and evidence' },
  'journal-and-ledgers': { ar: 'قيود اليومية والأستاذ', en: 'Journals and ledgers' },
  reconciliations: { ar: 'المطابقات والتسويات', en: 'Reconciliations and adjustments' },
  'financial-statements': { ar: 'القوائم المالية', en: 'Financial statements' },
  'analysis-and-controls': { ar: 'التحليل والرقابة', en: 'Analysis and controls' },
  'sector-practice': { ar: 'التطبيق القطاعي', en: 'Sector practice' }
};

export function renderRoadmapView(lang: Lang, onBack: () => void): HTMLElement {
  const ar = lang === 'ar';
  const root = document.createElement('main');
  root.className = 'card';
  const title = document.createElement('h2');
  title.textContent = ar ? 'خريطة طريق المحاسب' : 'Accountant roadmap';
  const back = document.createElement('button');
  back.type = 'button';
  back.className = 'btn';
  back.textContent = ar ? 'العودة للمكتبة' : 'Back to library';
  back.onclick = onBack;
  const status = document.createElement('p');
  status.setAttribute('aria-live', 'polite');
  const list = document.createElement('ol');
  let saved: unknown = [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    saved = raw ? JSON.parse(raw) as unknown : [];
  } catch {
    status.textContent = ar
      ? 'تعذر قراءة التقدم المحفوظ؛ ستبقى هذه الجلسة متاحة.'
      : 'Saved progress could not be read; this session is still available.';
  }
  let progress = normalizeRoadmapProgress(saved);
  function saveProgress(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
      status.textContent = ar
        ? `اكتملت ${progress.length} من ${ROADMAP_STEPS.length} مراحل.`
        : `${progress.length} of ${ROADMAP_STEPS.length} stages complete.`;
    } catch {
      status.textContent = ar
        ? 'تعذر حفظ التقدم على هذا الجهاز.'
        : 'Progress could not be saved on this device.';
    }
  }
  for (const step of ROADMAP_STEPS) {
    const item = document.createElement('li');
    const label = document.createElement('label');
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = progress.includes(step.id);
    checkbox.onchange = () => {
      progress = updateRoadmapProgress(progress, step.id, checkbox.checked);
      saveProgress();
    };
    label.append(checkbox, document.createTextNode(` ${LABELS[step.id][lang]}`));
    item.appendChild(label);
    list.appendChild(item);
  }
  root.append(title, back, status, list);
  saveProgress();
  return root;
}
