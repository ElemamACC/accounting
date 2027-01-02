import { safeHtml } from '../safeHtml.js';
export function createProgressRing(percent: number, label: string, sublabel: string, color = '#0f766e', size = 86): HTMLElement {
  const safePct = Math.max(0, Math.min(100, Math.round(percent)));
  const stroke = 7;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (safePct / 100) * circumference;

  const card = document.createElement('div');
  card.className = 'progress-ring-card';
  card.innerHTML = safeHtml(`
    <div class="progress-ring-wrap" style="width:${size}px;height:${size}px">
      <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true">
        <circle class="progress-ring-bg" cx="${size / 2}" cy="${size / 2}" r="${radius}" stroke-width="${stroke}" />
        <circle class="progress-ring-fg" cx="${size / 2}" cy="${size / 2}" r="${radius}" stroke-width="${stroke}"
          stroke="${color}" stroke-dasharray="${circumference}" stroke-dashoffset="${offset}" />
      </svg>
      <span class="progress-ring-val"><bdi dir="ltr">${safePct}%</bdi></span>
    </div>
    <strong class="progress-ring-title">${label}</strong>
    <small class="progress-ring-sub">${sublabel}</small>
  `);
  return card;
}