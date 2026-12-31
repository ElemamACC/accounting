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
  tools: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>'
} as const;
export function renderHomeExperience(lang: Lang, attempts: AttemptRecord[], onNavigate: (route: HomeRoute) => void, onOpenCv: () => void): HTMLElement {
  const ar = lang === 'ar';
  const exp = document.createElement('section'); exp.className = 'dashboard-experience';
  const examCount = new Set(attempts.filter((a) => a.mode === 'exam' && a.status === 'completed').map((a) => a.projectId)).size;
  const pct = Math.round((Math.min(examCount, 3) / 3) * 100);
  const hero = document.createElement('section'); hero.className = 'card dashboard-hero';
  hero.innerHTML = `<div class="hero-welcome"><h2>${ar ? 'أهلاً بك في ElemamACC' : 'Welcome to ElemamACC'}</h2><p>${ar ? 'تدريب عملي تدرجي محفوظ محلياً على جهازك.' : 'Practical step-by-step training saved locally.'}</p></div><div class="hero-progress"><span>${ar ? `التقدم: ${pct}%` : `Progress: ${pct}%`}</span><progress max="3" value="${Math.min(examCount, 3)}"></progress></div><div class="hero-ifrs-alert" role="note">${ar ? '⚠️ معيار IFRS 18: تُطبق مفاهيمه للفترات السارية' : '⚠️ IFRS 18: Applied for effective periods'}</div>`;
  exp.appendChild(hero);
  const sectorsSection = document.createElement('div'); sectorsSection.className = 'sectors-strip-wrap';
  const secHeader = document.createElement('div'); secHeader.className = 'section-mini-header';
  secHeader.innerHTML = `<span>${ar ? 'القطاعات المحاسبية (9)' : 'Accounting Sectors (9)'}</span><small>${ar ? 'تدريب متخصص لكل نشاط' : 'Specialized sector cases'}</small>`;
  const secPills = document.createElement('div'); secPills.className = 'sectors-pills-bar';
  const secs: [string, string, string][] = [['التجارية','Commercial',ICONS.commercial],['الخدمية','Service',ICONS.service],['الصناعية','Manufacturing',ICONS.manufacturing],['المقاولات','Construction',ICONS.construction],['الخرسانة الجاهزة','Ready-Mix',ICONS.concrete],['التخليص الجمركي','Customs',ICONS.customs],['المطاعم','Restaurants',ICONS.restaurants],['الفنادق','Hotels',ICONS.hotels],['المستشفيات','Healthcare',ICONS.healthcare]];
  for (const [tAr, tEn, icon] of secs) {
    const pill = document.createElement('button'); pill.type = 'button'; pill.className = 'sector-pill-btn';
    pill.innerHTML = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${icon}</svg><span>${ar ? tAr : tEn}</span>`;
    pill.onclick = () => onNavigate('sectors'); secPills.appendChild(pill);
  }
  sectorsSection.append(secHeader, secPills); exp.appendChild(sectorsSection);
  const toolsHeader = document.createElement('div'); toolsHeader.className = 'section-mini-header';
  toolsHeader.innerHTML = `<span>${ar ? 'الأدوات والحلول الذكية' : 'Smart Tools & Solutions'}</span>`; exp.appendChild(toolsHeader);
  const mkCard = (tAr: string, tEn: string, dAr: string, dEn: string, svgInner: string, badgeBg: string, badgeFg: string, fn: () => void) => {
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'bento-card';
    btn.style.setProperty('--badge-bg', badgeBg); btn.style.setProperty('--badge-fg', badgeFg);
    btn.innerHTML = `<span class="bento-icon-badge" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${svgInner}</svg></span><div class="bento-text"><h3>${ar ? tAr : tEn}</h3><p>${ar ? dAr : dEn}</p></div>`;
    btn.onclick = fn; return btn;
  };
  const r6 = document.createElement('div'); r6.className = 'bento-row-6';
  r6.append(
    mkCard('الأكاديمية والمعايير','Academy & IFRS','المعايير الدولية والقاموس','Standards & Audio Glossary',ICONS.academy,'#ccfbf1','#0f766e',() => onNavigate('reference')),
    mkCard('تحليل البيانات المالية','Data Analysis','أعمار الديون وباريتو 80/20','Aging & Pareto 80/20',ICONS.analysis,'#e0f2fe','#0369a1',() => { localStorage.setItem('elemamacc-library-tab','dataLab'); onNavigate('library'); }),
    mkCard('مختبر شجرة الحسابات','Chart of Accounts','تأسيس الشجرة وتوجيه البنود','Build COA & Classify Items',ICONS.academy,'#ccfbf1','#0f766e',() => onNavigate('chartLab')),
    mkCard('أكاديمية الأوفيس','Office Academy','أدلة Excel وWord وPowerPoint','Excel, Word & PPT Guides',ICONS.analysis,'#e0f2fe','#0369a1',() => onNavigate('officeAcademy')),
    mkCard('الذكاء الاصطناعي','Applied AI','دليل المنصات ومكتبة الأوامر','AI Platforms & Prompts',ICONS.ai,'#f3e8ff','#7e22ce',() => { localStorage.setItem('elemamacc-library-tab','careerTools'); localStorage.setItem('elemamacc-career-tab','ai'); onNavigate('library'); }),
    mkCard('الجدوى والخزينة','Toolbox & ERP','دراسات الجدوى، الضرائب والتدقيق','Feasibility, Tax, ERP & Audit',ICONS.tools,'#fef3c7','#b45309',() => onNavigate('erp'))
  );
  exp.appendChild(r6);
  const guide = document.createElement('div'); guide.className = 'beginner-bar';
  guide.innerHTML = `<strong style="color:var(--primary)">${ar ? '🧭 مسار المبتدئ:' : '🧭 Quick Path:'}</strong>`;
  const steps: [string, string, () => void][] = [['1. شجرة الحسابات','1. Chart Setup',() => onNavigate('chartLab')],['2. القواعد والمعايير','2. Rules & IFRS',() => onNavigate('reference')],['3. التدريب العملي','3. Guided Practice',() => { localStorage.setItem('elemamacc-autostart-practice','./content/project-service-01.json'); window.dispatchEvent(new HashChangeEvent('hashchange')); }],['📄 منشئ السيرة الذاتية الذكي','📄 Smart CV Builder',() => { location.hash = '#cv'; onOpenCv(); }]];
  const sWrap = document.createElement('div'); sWrap.style.cssText = 'display:flex;flex-wrap:wrap;gap:.35rem';
  for (const [lAr, lEn, fn] of steps) {
    const b = document.createElement('button'); b.type = 'button'; b.className = lEn.includes('CV') ? 'btn btn-primary' : 'btn';
    b.style.cssText = 'padding:.26rem .65rem;font-size:.75rem;min-height:34px;border-radius:999px';
    b.textContent = ar ? lAr : lEn; b.onclick = fn; sWrap.appendChild(b);
  }
  guide.appendChild(sWrap); exp.appendChild(guide); return exp;
}
export function openInstallDialog(lang: Lang): void {
  const ar = lang === 'ar'; const d = document.createElement('dialog'); d.className = 'install-dialog';
  d.innerHTML = `<div style="display:grid;grid-template-columns:1.6fr 1fr;gap:.5rem;margin-bottom:.75rem"><img src="./preview-devices.jpg" alt="ElemamACC Devices" style="width:100%;height:155px;object-fit:cover;border-radius:10px;border:1px solid var(--border)"/><img src="./screenshot-mobile.png" alt="ElemamACC Mobile" style="width:100%;height:155px;object-fit:cover;object-position:top;border-radius:10px;border:1px solid var(--border)"/></div><h2 style="margin-top:0;color:var(--primary)">${ar ? 'تحميل وتثبيت تطبيق ElemamACC 📲' : 'Download & Install ElemamACC 📲'}</h2><p style="font-size:0.88rem;color:var(--muted);margin-bottom:.75rem">${ar ? 'اختر نسخة جهازك للتحميل المباشر أو ثبّت التطبيق مباشرة من المتصفح للعمل أوفلاين وتلقي التحديثات تلقائياً:' : 'Download directly for your device or install via browser for automatic updates:'}</p><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:.5rem;margin-bottom:.85rem"><a class="btn btn-primary" style="min-height:44px;text-decoration:none" href="./downloads/ElemamACC.apk" download>🤖 Android (.apk)<br/><small style="opacity:.85;font-weight:500">907 KB</small></a><a class="btn" style="min-height:44px;text-decoration:none;border-color:var(--primary)" href="./downloads/ElemamACC-Windows.zip" download>💻 Windows (.zip)<br/><small style="color:var(--muted);font-weight:500">348 KB</small></a><a class="btn" style="min-height:44px;text-decoration:none;border-color:var(--primary)" href="./downloads/ElemamACC-iOS.zip" download>🍎 iOS (.zip)<br/><small style="color:var(--muted);font-weight:500">513 KB</small></a></div><div class="doc-box" style="font-size:0.84rem;line-height:1.6;margin:0 0 .75rem"><strong>⚡ ${ar ? 'التثبيت السريع (PWA - تحديث تلقائي):' : 'Instant PWA Install (Auto-Update):'}</strong><br/>• <strong>Android / Windows:</strong> ${ar ? 'اضغط تثبيت من شريط العنوان أو القائمة (⋮).' : 'Click Install in address bar or Menu (⋮).'}<br/>• <strong>iPhone / iPad (Safari):</strong> ${ar ? 'زر المشاركة (⬆️) ← إضافة إلى الصفحة الرئيسية.' : 'Share (⬆️) -> Add to Home Screen.'}</div>`;
  const actions = document.createElement('div'); actions.style.cssText = 'display:flex;gap:0.5rem;justify-content:flex-end;flex-wrap:wrap;';
  if (deferredInstallPrompt) { const i = document.createElement('button'); i.type = 'button'; i.className = 'btn btn-primary'; i.style.minHeight = '44px'; i.textContent = ar ? '⚡ تثبيت فوري من المتصفح' : '⚡ Instant Browser Install'; i.onclick = async () => { await deferredInstallPrompt?.prompt(); deferredInstallPrompt = null; d.close(); }; actions.appendChild(i); }
  const c = document.createElement('button'); c.type = 'button'; c.className = 'btn'; c.style.minHeight = '44px'; c.textContent = ar ? 'إغلاق' : 'Close'; c.onclick = () => d.close();
  actions.appendChild(c); d.appendChild(actions); document.body.appendChild(d); d.addEventListener('close', () => d.remove(), { once: true }); d.showModal();
}
