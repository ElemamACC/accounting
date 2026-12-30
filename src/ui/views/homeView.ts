import { showToast } from '../components/toast.js';
import type { AttemptRecord, Lang } from '../../domain/types.js';
import './home.css';

type HomeRoute = 'dashboard' | 'reference' | 'library' | 'analysis' | 'feasibility' | 'readiness' | 'about' | 'erp' | 'sectors' | 'chartLab' | 'officeAcademy';
interface DeferredInstallPrompt extends Event { prompt(): Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>; }
let deferredInstallPrompt: DeferredInstallPrompt | null = null;
window.addEventListener('beforeinstallprompt', (e: Event) => { e.preventDefault(); deferredInstallPrompt = e as DeferredInstallPrompt; });

export function toggleTheme(lang: Lang): void {
  const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = theme;
  localStorage.setItem('elemamacc-theme', theme);
  showToast(theme === 'dark' ? (lang === 'ar' ? 'تم تفعيل الوضع الليلي الزجاجي' : 'Dark Glass mode enabled') : (lang === 'ar' ? 'تم تفعيل الوضع النهاري الدافئ' : 'Warm Light mode enabled'));
}

const ICONS = {
  commercial: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
  service: '<rect width="20" height="14" x="2" y="7" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
  manufacturing: '<path d="M2 20a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8l-7 5V8l-7 5V4a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/>',
  construction: '<path d="M2 18a1 1 0 0 0 1 1h18a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1H3a1 1 0 0 0-1 1v2z"/><path d="M10 15V6a2 2 0 0 1 4 0v9"/><path d="M4 15v-3a6 6 0 0 1 6-6"/><path d="M14 6a6 6 0 0 1 6 6v3"/>',
  concrete: '<path d="M10 17h4V5H2v12h3"/><path d="M20 17h2v-3.34a4 4 0 0 0-1.17-2.83L19 9h-5"/><circle cx="7.5" cy="17.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>',
  customs: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
  restaurants: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
  hotels: '<path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/><path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/><path d="M10 6h4M10 10h4M10 14h4M10 18h4"/>',
  healthcare: '<path d="M12 6v4M14 8h-4"/><path d="M14 21v-3a2 2 0 0 0-4 0v3"/><path d="M18 11h2a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2h2"/><path d="M18 21V5a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16"/>',
  academy: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
  analysis: '<path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/>',
  ai: '<path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2M20 14h2M15 13v2M9 13v2"/>',
  tools: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
  cv: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><circle cx="10" cy="12" r="2"/><path d="M14 17a4 4 0 0 0-8 0"/>'
} as const;

export function renderHomeExperience(lang: Lang, attempts: AttemptRecord[], onNavigate: (route: HomeRoute) => void, onOpenCv: () => void): HTMLElement {
  const ar = lang === 'ar';
  const exp = document.createElement('section');
  exp.className = 'dashboard-experience';

  const examCount = new Set(attempts.filter((a) => a.mode === 'exam' && a.status === 'completed').map((a) => a.projectId)).size;
  const pct = Math.round((Math.min(examCount, 3) / 3) * 100);

  const hero = document.createElement('section');
  hero.className = 'card dashboard-hero';
  hero.innerHTML = `<div class="hero-welcome"><h2>${ar ? 'أهلاً بك في ElemamACC' : 'Welcome to ElemamACC'}</h2><p>${ar ? 'تدريب عملي تدرجي محفوظ محلياً على جهازك.' : 'Practical step-by-step training saved locally.'}</p></div><div class="hero-progress"><span>${ar ? `التقدم: ${pct}%` : `Progress: ${pct}%`}</span><progress max="3" value="${Math.min(examCount, 3)}"></progress></div><div class="hero-ifrs-alert" role="note">${ar ? 'تنبيه IFRS 18: القوائم تُعدّ وفق معيار IFRS 18 (2027)' : 'IFRS 18 Alert: Statements follow IFRS 18 (2027)'}</div>`;
  exp.appendChild(hero);

  const mkCard = (tAr: string, tEn: string, dAr: string, dEn: string, svgInner: string, badgeBg: string, badgeFg: string, cls: string, fn: () => void) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `bento-card ${cls}`.trim();
    btn.style.setProperty('--badge-bg', badgeBg);
    btn.style.setProperty('--badge-fg', badgeFg);
    btn.setAttribute('aria-label', ar ? `${tAr}: ${dAr}` : `${tEn}: ${dEn}`);
    btn.innerHTML = `<span class="bento-icon-badge" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${svgInner}</svg></span><div class="bento-text"><h3>${ar ? tAr : tEn}</h3><p>${ar ? dAr : dEn}</p></div>`;
    btn.onclick = fn;
    return btn;
  };

  const secs: [string, string, string, string, string, string, string][] = [
    ['التجارية', 'Commercial', 'الجرد المستمر وECL', 'Perpetual & ECL', ICONS.commercial, '#e0f2fe', '#0369a1'],
    ['الخدمية', 'Service', 'الدورة الكاملة', 'Full Cycle', ICONS.service, '#ccfbf1', '#0f766e'],
    ['الصناعية', 'Manufacturing', 'المواد وWIP', 'Materials & WIP', ICONS.manufacturing, '#fef3c7', '#b45309'],
    ['المقاولات', 'Construction', 'نسبة الإنجاز IFRS 15', 'Progress IFRS 15', ICONS.construction, '#ffedd5', '#c2410c'],
    ['الخرسانة الجاهزة', 'Ready-Mix', 'خلطات المحطة والتوصيل', 'Batching & Delivery', ICONS.concrete, '#f1f5f9', '#334155'],
    ['التخليص الجمركي', 'Customs', 'العهدة والإقرار الجمركي', 'Advances & Form', ICONS.customs, '#e0e7ff', '#4338ca'],
    ['المطاعم', 'Restaurants', 'تقرير Z وFood Cost', 'Z-Report & Food Cost', ICONS.restaurants, '#ffe4e6', '#be123c'],
    ['الفنادق', 'Hotels', 'الإشغال وADR وRevPAR', 'Occupancy & RevPAR', ICONS.hotels, '#f3e8ff', '#7e22ce'],
    ['المستشفيات', 'Healthcare', 'المطالبات والمرفوضات', 'Claims & Denials', ICONS.healthcare, '#dcfce7', '#15803d']
  ];

  const r9 = document.createElement('div'); r9.className = 'bento-row-9';
  for (const [tAr, tEn, dAr, dEn, icon, bg, fg] of secs) { r9.appendChild(mkCard(tAr, tEn, dAr, dEn, icon, bg, fg, '', () => onNavigate('sectors'))); }
  const r7 = document.createElement('div'); r7.className = 'bento-row-7';
  const guide = document.createElement('div');
  guide.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:.4rem;padding:.45rem .75rem;border-radius:12px;background:var(--surface-raised);border:1px solid var(--border);font-size:.76rem';
  guide.innerHTML = `<strong style="color:var(--primary)">${ar ? '🧭 مسار المبتدئ (ابدأ من هنا):' : '🧭 Beginner Path (Start Here):'}</strong>`;
  const steps: [string, string, () => void][] = [
    ['1. شجرة الحسابات', '1. Chart of Accounts', () => onNavigate('chartLab')],
    ['2. القواعد والمعايير', '2. Rules & Standards', () => onNavigate('reference')],
    ['3. التدريب العملي', '3. Guided Practice', () => { localStorage.setItem('elemamacc-open-project', './content/project-service-01.json'); window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' }); }],
    ['4. سيرتك الذاتية', '4. Build CV', () => { location.hash = '#cv'; onOpenCv(); }]
  ];
  const sWrap = document.createElement('div');
  sWrap.style.cssText = 'display:flex;flex-wrap:wrap;gap:.35rem';
  for (const [lAr, lEn, fn] of steps) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn';
    b.style.cssText = 'padding:.24rem .6rem;font-size:.73rem;min-height:32px;border-radius:999px';
    b.textContent = ar ? lAr : lEn; b.onclick = fn; sWrap.appendChild(b);
  }
  guide.appendChild(sWrap);
  exp.append(guide, r9, r7);
  r7.append(
    mkCard('الأكاديمية والمعايير', 'Academy & Standards', 'المعايير الدولية، القاموس الناطق، والمراجع', 'IFRS/IAS, Audio Glossary & References', ICONS.academy, '#ccfbf1', '#0f766e', 'bento-mid', () => onNavigate('reference')),
    mkCard('تحليل البيانات المالية', 'Financial Data Analysis', 'أعمار الديون، باريتو 80/20، وكشف الشذوذ', 'Aging, Pareto 80/20 & Anomaly Detection', ICONS.analysis, '#e0f2fe', '#0369a1', 'bento-mid', () => { localStorage.setItem('elemamacc-library-tab', 'dataLab'); onNavigate('library'); }),
    mkCard('مختبر شجرة الحسابات وتوجيه البنود', 'Chart Builder & Classification Lab', 'تأسيس الشجرة من الصفر وتوجيه 80+ بنداً بالتعليل الفوري للصواب والخطأ', 'Build Chart of Accounts & classify items with instant explanations', ICONS.academy, '#ccfbf1', '#0f766e', 'bento-half', () => onNavigate('chartLab')),
    mkCard('أكاديمية الأوفيس وتحليل البيانات (5 PDF)', 'Office & Data Analysis (5 PDF)', 'دليل Excel وWord وPowerPoint وAccess وتحليل البيانات عربي + إنجليزي', 'Bilingual PDF guides for Excel, Word, PPT, Access & Data Analysis', ICONS.analysis, '#e0f2fe', '#0369a1', 'bento-half', () => onNavigate('officeAcademy')),
    mkCard('الذكاء الاصطناعي', 'Applied AI Guide', 'دليل المنصات ومكتبة الأوامر المحاسبية', 'AI Platforms & Prompt Library', ICONS.ai, '#f3e8ff', '#7e22ce', 'bento-mid', () => { localStorage.setItem('elemamacc-library-tab', 'careerTools'); localStorage.setItem('elemamacc-career-tab', 'ai'); onNavigate('library'); }),
    mkCard('الجدوى والخزينة والضرائب والتدقيق', 'Feasibility, Treasury, Tax & Audit', 'صندوق الأدوات الشامل، ERP، الزكاة، الأرشفة، ومساري الوظيفي', 'Full Toolbox, ERP, Zakat, Archive & Readiness', ICONS.tools, '#fef3c7', '#b45309', 'bento-wide', () => onNavigate('erp')),
    mkCard('منشئ السيرة الذاتية الذكي', 'Smart CV Builder', 'أنشئ سيرتك الذاتية محلياً بخصوصية 100% مع معاينة A4 حية وتصدير Word/PDF', 'Build your CV locally with 100% privacy, live A4 preview & Word/PDF export', ICONS.cv, '#d1fae5', '#047857', 'bento-cv cv-promo', () => { location.hash = '#cv'; onOpenCv(); })
  );

  return exp;
}

export function openInstallDialog(lang: Lang): void {
  const ar = lang === 'ar';
  const d = document.createElement('dialog');
  d.className = 'install-dialog';
  d.innerHTML = `<h2 style="margin-top:0;color:var(--primary)">${ar ? 'تثبيت تطبيق ElemamACC أوفلاين 📲' : 'Install ElemamACC Offline App 📲'}</h2><p style="font-size:0.9rem;color:var(--muted)">${ar ? 'المنصة مبنية بتقنية PWA وتُثبّت مباشرة كبرنامج على هاتفك أو حاسوبك بدون متجر أو ملفات خارجية:' : 'Install directly as a native-like offline app on phone or desktop:'}</p><div class="doc-box" style="font-size:0.88rem;line-height:1.7"><strong>🤖 Android / Windows (Chrome / Edge):</strong> ${ar ? 'اضغط أيقونة التثبيت في شريط العنوان أو القائمة (⋮) ← تثبيت التطبيق.' : 'Click Install icon in address bar or Menu (⋮) -> Install App.'}<br/><strong>🍎 iPhone / iPad (Safari):</strong> ${ar ? 'اضغط زر المشاركة (⬆️) ← إضافة إلى الصفحة الرئيسية.' : 'Tap Share (⬆️) -> Add to Home Screen.'}</div>`;
  const actions = document.createElement('div');
  actions.style.cssText = 'display:flex;gap:0.5rem;justify-content:flex-end;flex-wrap:wrap;';
  if (deferredInstallPrompt) {
    const i = document.createElement('button'); i.type = 'button'; i.className = 'btn btn-primary'; i.style.minHeight = '44px';
    i.textContent = ar ? '⚡ تثبيت التطبيق الآن' : '⚡ Install App Now';
    i.onclick = async () => { await deferredInstallPrompt?.prompt(); deferredInstallPrompt = null; d.close(); };
    actions.appendChild(i);
  }
  const c = document.createElement('button'); c.type = 'button'; c.className = 'btn'; c.style.minHeight = '44px';
  c.textContent = ar ? 'إغلاق' : 'Close'; c.onclick = () => d.close();
  actions.appendChild(c); d.appendChild(actions); document.body.appendChild(d);
  d.addEventListener('close', () => d.remove(), { once: true }); d.showModal();
}