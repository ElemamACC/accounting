import { createSquircleIcon, UI_ICONS, type BadgeTone } from '../components/iconBadges.js';
import type { Lang } from '../../domain/types.js';

type Localized = { ar: string; en: string };
type Guide = { reviewNote: Localized; platforms: { id: string; name: string; icon: string; url: string; bestUse: Localized }[]; security: { ar: string[]; en: string[] } };
type PromptList = { prompts: { id: string; title: Localized; text: Localized }[] };

export async function renderAIGuideView(lang: Lang): Promise<HTMLElement> {
  const ar = lang === 'ar';
  const root = document.createElement('section');
  root.className = 'bento-cards';
  try {
    const [guideResponse, promptResponse] = await Promise.all([fetch('./library/ai-guide.json'), fetch('./library/ai-prompts.json')]);
    if (!guideResponse.ok || !promptResponse.ok) throw new Error('Guide unavailable.');
    const guide = await guideResponse.json() as Guide;
    const prompts = await promptResponse.json() as PromptList;
    const note = document.createElement('p');
    note.className = 'career-notice';
    note.textContent = guide.reviewNote[lang];
    root.appendChild(note);
    for (const platform of guide.platforms) {
      const card = document.createElement('article');
      card.className = 'career-card';
      const tone: BadgeTone = platform.id.includes('gpt') ? 'emerald' : platform.id.includes('claude') ? 'amber' : 'violet';
      const header = document.createElement('div');
      header.style.cssText = 'display:flex;align-items:center;gap:0.65rem;margin-bottom:0.5rem;';
      const icon = createSquircleIcon(UI_ICONS.sparkle, tone, 36);
      const title = document.createElement('h3');
      title.style.margin = '0';
      title.textContent = platform.name;
      header.append(icon, title);
      const use = document.createElement('p');
      use.textContent = platform.bestUse[lang];
      const link = document.createElement('a');
      link.className = 'btn';
      link.href = platform.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = ar ? 'فتح المنصة ↗' : 'Open provider ↗';
      card.append(header, use, link);
      root.appendChild(card);
    }
    const security = document.createElement('article');
    security.className = 'career-card';
    const securityTitle = document.createElement('h3');
    securityTitle.textContent = ar ? 'السرية والتحقق البشري' : 'Confidentiality and human review';
    const securityList = document.createElement('ul');
    for (const line of guide.security[lang]) {
      const item = document.createElement('li');
      item.textContent = line;
      securityList.appendChild(item);
    }
    security.append(securityTitle, securityList);
    root.appendChild(security);
    const promptHeading = document.createElement('h3');
    promptHeading.style.gridColumn = '1 / -1';
    promptHeading.textContent = ar ? `مكتبة الأوامر (${prompts.prompts.length})` : `Prompt library (${prompts.prompts.length})`;
    root.appendChild(promptHeading);
    for (const prompt of prompts.prompts) {
      const card = document.createElement('details');
      card.className = 'career-card';
      const summary = document.createElement('summary');
      summary.textContent = prompt.title[lang];
      const content = document.createElement('p');
      content.textContent = prompt.text[lang];
      const copy = document.createElement('button');
      copy.type = 'button';
      copy.className = 'btn';
      copy.textContent = ar ? 'نسخ الأمر' : 'Copy prompt';
      const status = document.createElement('span');
      status.setAttribute('role', 'status');
      copy.onclick = async () => {
        try { await navigator.clipboard.writeText(prompt.text[lang]); status.textContent = ar ? 'نُسخ الأمر.' : 'Prompt copied.'; }
        catch { status.textContent = ar ? 'تعذر النسخ من هذا المتصفح.' : 'Clipboard access is unavailable.'; }
      };
      card.append(summary, content, copy, status);
      root.appendChild(card);
    }
  } catch {
    const error = document.createElement('p');
    error.setAttribute('role', 'alert');
    error.textContent = ar ? 'تعذر تحميل دليل الذكاء الاصطناعي.' : 'The AI guide could not be loaded.';
    root.appendChild(error);
  }
  return root;
}
