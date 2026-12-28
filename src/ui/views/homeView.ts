import { showToast } from '../components/toast.js';
import type { AttemptRecord, Lang } from '../../domain/types.js';
import './home.css';

type HomeRoute = 'dashboard' | 'reference' | 'library' | 'analysis' | 'feasibility' | 'readiness' | 'about' | 'erp' | 'sectors';
interface DeferredInstallPrompt extends Event { prompt(): Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>; }
let deferredInstallPrompt: DeferredInstallPrompt | null = null;
window.addEventListener('beforeinstallprompt', (e: Event) => { e.preventDefault(); deferredInstallPrompt = e as DeferredInstallPrompt; });

export function toggleTheme(lang: Lang): void {
  const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = theme;
  localStorage.setItem('elemamacc-theme', theme);
  showToast(theme === 'dark' ? (lang === 'ar' ? 'تم تفعيل الوضع الليلي' : 'Dark mode') : (lang === 'ar' ? 'تم تفعيل الوضع النهاري' : 'Light mode'));
}

export function renderHomeExperience(lang: Lang, attempts: AttemptRecord[], onNavigate: (route: HomeRoute) => void, onOpenCv: () => void): HTMLElement {
  const ar = lang === 'ar';
  const exp = document.createElement('section'); exp.className = 'dashboard-experience';
  const examCount = new Set(attempts.filter((a) => a.mode === 'exam' && a.status === 'completed').map((a) => a.projectId)).size;
  const pct = Math.round((Math.min(examCount, 3) / 3) * 100);
  const hero = document.createElement('section'); hero.className = 'card dashboard-hero';
  hero.innerHTML = `<div class="hero-welcome"><h2>${ar ? 'أهلاً بك في ElemamACC' : 'Welcome to ElemamACC'}</h2><p>${ar ? 'تدريب عملي تدرجي محفوظ محلياً على جهازك.' : 'Practical step-by-step training saved locally.'}</p></div><div class="hero-progress"><span>${ar ? `التقدم: ${pct}%` : `Progress: ${pct}%`}</span><progress max="3" value="${Math.min(examCount, 3)}"></progress></div><div class="hero-ifrs-alert" role="note">${ar ? 'تنبيه IFRS 18: القوائم تُعدّ وفق معيار IFRS 18 (2027)' : 'IFRS 18 Alert: Statements follow IFRS 18 (2027)'}</div>`;
  exp.appendChild(hero);

  const mkCard = (tAr: string, tEn: string, dAr: string, dEn: string, icon: string, cls: string, fn: () => void, pri = false) => {
    const c = document.createElement('div'); c.className = `card bento-card ${cls}`;
    c.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="${icon}"/></svg><h3>${ar ? tAr : tEn}</h3><p>${ar ? dAr : dEn}</p>`;
    const b = document.createElement('button'); b.type = 'button'; b.className = `btn ${pri ? 'btn-primary' : ''}`; b.textContent = ar ? 'فتح' : 'Open'; b.onclick = fn;
    c.appendChild(b); return c;
  };

  const secs: [string, string, string, string][] = [
    ['التجارية', 'Commercial', 'الجرد المستمر وECL', 'Perpetual & ECL'], ['الخدمية', 'Service', 'الدورة الكاملة', 'Full Cycle'], ['الصناعية', 'Manufacturing', 'المواد وWIP', 'Materials & WIP'],
    ['المقاولات', 'Construction', 'نسبة الإنجاز IFRS 15', 'Progress IFRS 15'], ['الخرسانة الجاهزة', 'Ready-Mix', 'خلطات المحطة والتوصيل', 'Batching & Delivery'], ['التخليص الجمركي', 'Customs', 'العهدة والإقرار الجمركي', 'Advances & Form'],
    ['المطاعم', 'Restaurants', 'تقرير Z وFood Cost', 'Z-Report & Food Cost'], ['الفنادق', 'Hotels', 'الإشغال وADR وRevPAR', 'Occupancy & RevPAR'], ['المستشفيات', 'Healthcare', 'المطالبات والمرفوضات', 'Claims & Denials']
  ];
  for (const [tAr, tEn, dAr, dEn] of secs) exp.appendChild(mkCard(tAr, tEn, dAr, dEn, 'M3 3h7v7H3z M14 3h7v7h-7z M14 14h7v7h-7z M3 14h7v7H3z', '', () => onNavigate('sectors'), true));

  exp.append(
    mkCard('الأكاديمية والمعايير', 'Academy & Standards', 'المعايير الدولية، القاموس الناطق، والمراجع', 'IFRS/IAS, Audio Glossary & References', 'M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z', 'bento-mid', () => onNavigate('reference')),
    mkCard('تحليل البيانات المالية', 'Financial Data Analysis', 'أعمار الديون، باريتو 80/20، وكشف الشذوذ', 'Aging, Pareto 80/20 & Anomaly Detection', 'M18 20V10 M12 20V4 M6 20v-6 M3 20h18', 'bento-mid', () => { localStorage.setItem('elemamacc-library-tab', 'dataLab'); onNavigate('library'); }),
    mkCard('الذكاء الاصطناعي', 'Applied AI Guide', 'دليل المنصات ومكتبة الأوامر المحاسبية', 'AI Platforms & Prompt Library', 'M12 2a4 4 0 0 1 4 4v2h2a4 4 0 0 1 4 4v4a4 4 0 0 1-4 4h-2v2a4 4 0 0 1-8 0v-2H6a4 4 0 0 1-4-4v-4a4 4 0 0 1 4-4h2V6a4 4 0 0 1 4-4z', 'bento-mid', () => { localStorage.setItem('elemamacc-library-tab', 'careerTools'); localStorage.setItem('elemamacc-career-tab', 'ai'); onNavigate('library'); }),
    mkCard('الجدوى والخزينة والضرائب والتدقيق', 'Feasibility, Treasury, Tax & Audit', 'صندوق الأدوات الشامل، ERP، الزكاة، الأرشفة، ومساري الوظيفي', 'Full Toolbox, ERP, Zakat, Archive & Readiness', 'M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z', 'bento-wide', () => onNavigate('erp')),
    mkCard('منشئ السيرة الذاتية الذكي', 'Smart CV Builder', 'أنشئ سيرتك الذاتية محلياً بخصوصية 100% مع معاينة A4 حية وتصدير Word/PDF', 'Build your CV locally with 100% privacy, live A4 preview & Word/PDF export', 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'bento-cv cv-promo', () => { location.hash = '#cv'; onOpenCv(); })
  );
  return exp;
}

export function openInstallDialog(lang: Lang): void {
  const ar = lang === 'ar'; const d = document.createElement('dialog'); d.className = 'install-dialog';
  d.innerHTML = `<h2>${ar ? 'تحميل التطبيق 📲' : 'Install App 📲'}</h2><p>${ar ? 'افتح قائمة المتصفح واختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».' : 'Open browser menu and select Install App.'}</p>`;
  const c = document.createElement('button'); c.type = 'button'; c.className = 'btn'; c.textContent = ar ? 'إغلاق' : 'Close'; c.onclick = () => d.close();
  if (deferredInstallPrompt) { const i = document.createElement('button'); i.type = 'button'; i.className = 'btn btn-primary'; i.textContent = ar ? 'تثبيت الآن' : 'Install Now'; i.onclick = async () => { await deferredInstallPrompt?.prompt(); deferredInstallPrompt = null; d.close(); }; d.appendChild(i); }
  d.appendChild(c); document.body.appendChild(d); d.addEventListener('close', () => d.remove(), { once: true }); d.showModal();
}
