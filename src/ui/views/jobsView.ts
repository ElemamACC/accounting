import type { Lang } from '../../domain/types.js';

type JobSample = {
  notice: { ar: string; en: string };
  examples: { id: string; role: { ar: string; en: string }; skills: { ar: string[]; en: string[] } }[];
};

export async function renderJobsView(lang: Lang): Promise<HTMLElement> {
  const ar = lang === 'ar';
  const root = document.createElement('section');
  root.className = 'bento-cards';
  try {
    const response = await fetch('./library/jobs-samples.json');
    if (!response.ok) throw new Error('Job examples unavailable.');
    const data = await response.json() as JobSample;
    const note = document.createElement('p');
    note.className = 'career-notice';
    note.textContent = data.notice[lang];
    root.appendChild(note);
    for (const example of data.examples) {
      const card = document.createElement('article');
      card.className = 'career-card';
      const title = document.createElement('h3');
      title.textContent = example.role[lang];
      const list = document.createElement('ul');
      for (const skill of example.skills[lang]) {
        const item = document.createElement('li');
        item.textContent = skill;
        list.appendChild(item);
      }
      card.append(title, list);
      root.appendChild(card);
    }
  } catch {
    const error = document.createElement('p');
    error.setAttribute('role', 'alert');
    error.textContent = ar ? 'تعذر تحميل الأمثلة الوظيفية.' : 'Job examples could not be loaded.';
    root.appendChild(error);
  }
  return root;
}
