import { safeHtml } from '../safeHtml.js';
export type BadgeTone = 'teal'|'sky'|'amber'|'violet'|'rose'|'emerald'|'indigo'|'slate';
const T: Record<BadgeTone,{bg:string;fg:string;darkBg:string;darkFg:string}> = {
  teal:{bg:'#ccfbf1',fg:'#0f766e',darkBg:'rgba(20,184,166,.22)',darkFg:'#5eead4'},
  sky:{bg:'#e0f2fe',fg:'#0369a1',darkBg:'rgba(14,165,233,.22)',darkFg:'#7dd3fc'},
  amber:{bg:'#fef3c7',fg:'#b45309',darkBg:'rgba(245,158,11,.22)',darkFg:'#fcd34d'},
  violet:{bg:'#f3e8ff',fg:'#7e22ce',darkBg:'rgba(168,85,247,.22)',darkFg:'#d8b4fe'},
  rose:{bg:'#ffe4e6',fg:'#be123c',darkBg:'rgba(244,63,94,.22)',darkFg:'#fda4af'},
  emerald:{bg:'#d1fae5',fg:'#047857',darkBg:'rgba(16,185,129,.22)',darkFg:'#6ee7b7'},
  indigo:{bg:'#e0e7ff',fg:'#4338ca',darkBg:'rgba(99,102,241,.22)',darkFg:'#a5b4fc'},
  slate:{bg:'#f1f5f9',fg:'#334155',darkBg:'rgba(148,163,184,.22)',darkFg:'#cbd5e1'}
};
export const UI_ICONS = {
  commercial:'<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
  service:'<rect width="20" height="14" x="2" y="7" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
  manufacturing:'<path d="M2 20a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8l-7 5V8l-7 5V4a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/>',
  construction:'<path d="M2 18a1 1 0 0 0 1 1h18a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1H3a1 1 0 0 0-1 1v2z"/><path d="M10 15V6a2 2 0 0 1 4 0v9"/><path d="M4 15v-3a6 6 0 0 1 6-6"/><path d="M14 6a6 6 0 0 1 6 6v3"/>',
  concrete:'<path d="M10 17h4V5H2v12h3"/><path d="M20 17h2v-3.34a4 4 0 0 0-1.17-2.83L19 9h-5"/><circle cx="7.5" cy="17.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>',
  customs:'<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
  restaurants:'<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
  hotels:'<path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/><path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/><path d="M10 6h4M10 10h4M10 14h4M10 18h4"/>',
  healthcare:'<path d="M12 6v4M14 8h-4"/><path d="M14 21v-3a2 2 0 0 0-4 0v3"/><path d="M18 11h2a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2h2"/><path d="M18 21V5a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16"/>',
  summaries:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
  academy:'<path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>',
  career:'<path d="M12 2a4 4 0 0 1 4 4v2h2a4 4 0 0 1 4 4v4a4 4 0 0 1-4 4h-2v2a4 4 0 0 1-8 0v-2H6a4 4 0 0 1-4-4v-4a4 4 0 0 1 4-4h2V6a4 4 0 0 1 4-4z"/>',
  sparkle:'<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/>',
  calc:'<rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="8" y1="10" x2="8" y2="10.01"/><line x1="12" y1="10" x2="12" y2="10.01"/><line x1="16" y1="10" x2="16" y2="10.01"/>',
  tree:'<path d="M12 3v6"/><rect x="9" y="2" width="6" height="4" rx="1"/><path d="M5 15v-3a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3"/><rect x="2" y="15" width="6" height="4" rx="1"/><rect x="16" y="15" width="6" height="4" rx="1"/>',
  check:'<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
  folder:'<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>',
  search:'<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  table:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/>',
  scale:'<path d="M12 3v18M5 7h14M5 7l-3 6h6l-3-6zm14 0l-3 6h6l-3-6zM8 21h8"/>',
  clock:'<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  shield:'<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>'
} as const;
export function createSquircleIcon(svg:string, tone:BadgeTone='teal', size=32):HTMLSpanElement {
  const s = document.createElement('span'); s.className = 'ui-squircle-icon'; s.setAttribute('aria-hidden','true');
  s.style.setProperty('--sq-bg',T[tone].bg); s.style.setProperty('--sq-fg',T[tone].fg);
  s.style.setProperty('--sq-dark-bg',T[tone].darkBg); s.style.setProperty('--sq-dark-fg',T[tone].darkFg);
  s.style.width = `${size}px`; s.style.height = `${size}px`;
  s.innerHTML = safeHtml(`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${svg}</svg>`);
  return s;
}