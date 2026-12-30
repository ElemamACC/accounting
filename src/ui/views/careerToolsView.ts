import { createSquircleIcon, UI_ICONS } from '../components/iconBadges.js';
import type { Lang } from '../../domain/types.js';
import './career-tools.css';

type CareerTab = 'ai' | 'cv' | 'jobs';
const LABELS: Record<CareerTab, { ar: string; en: string }> = {
  ai: { ar: 'الذكاء الاصطناعي', en: 'Applied AI' },
  cv: { ar: 'منشئ السيرة الذاتية', en: 'CV builder' },
  jobs: { ar: 'أمثلة وظيفية', en: 'Job examples' }
};

export function renderCareerToolsView(lang: Lang, onBack: () => void): HTMLElement {
  const ar = lang === 'ar';
  const root = document.createElement('main');
  root.className = 'card';
  const heading = document.createElement('h2');
  heading.textContent = ar ? 'السيرة الذاتية والمهارات الرقمية' : 'CV and digital skills';
  const back = document.createElement('button');
  back.type = 'button';
  back.className = 'btn';
  back.textContent = ar ? 'العودة للمكتبة' : 'Back to library';
  back.onclick = onBack;
  const tabs = document.createElement('nav');
  tabs.className = 'career-tabs';
  const host = document.createElement('section');
  host.setAttribute('aria-live', 'polite');
  const requested = localStorage.getItem('elemamacc-career-tab');
  let active: CareerTab =
    requested === 'ai' || requested === 'cv' || requested === 'jobs' ? requested : 'ai';
  if (requested) localStorage.removeItem('elemamacc-career-tab');

  async function load(tab: CareerTab): Promise<void> {
    active = tab;
    for (const button of Array.from(tabs.querySelectorAll<HTMLButtonElement>('button'))) {
      button.classList.toggle('btn-primary', button.dataset.careerTab === tab);
    }
    host.replaceChildren();
    try {
      if (tab === 'ai') {
        const view = await import('./aiGuideView.js');
        host.replaceChildren(await view.renderAIGuideView(lang));
      } else if (tab === 'cv') {
        const view = await import('./cvView.js');
        host.replaceChildren(await view.renderCVView(lang));
      } else {
        const view = await import('./jobsView.js');
        host.replaceChildren(await view.renderJobsView(lang));
      }
    } catch {
      host.textContent = ar ? 'تعذر تحميل هذا القسم.' : 'This section could not be loaded.';
    }
  }

  for (const tab of ['ai', 'cv', 'jobs'] as const) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn';
    button.dataset.careerTab = tab;
    button.classList.add("icon-pill-btn");button.append(createSquircleIcon(tab==="ai"?UI_ICONS.sparkle:tab==="cv"?UI_ICONS.summaries:UI_ICONS.service,tab==="ai"?"violet":tab==="cv"?"emerald":"sky",24),document.createTextNode(LABELS[tab][lang]));
    button.onclick = () => void load(tab);
    tabs.appendChild(button);
  }
  root.append(heading, back, tabs, host);
  void load(active);
  return root;
}

