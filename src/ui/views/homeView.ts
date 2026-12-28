import { showToast } from '../components/toast.js';
import type { AttemptRecord, Lang } from '../../domain/types.js';
import './home.css';

type HomeRoute = 'dashboard' | 'reference' | 'library' | 'analysis' | 'feasibility' | 'readiness' | 'about' | 'erp' | 'sectors';

interface DeferredInstallPrompt extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

let deferredInstallPrompt: DeferredInstallPrompt | null = null;
window.addEventListener('beforeinstallprompt', (event: Event) => {
  event.preventDefault();
  deferredInstallPrompt = event as DeferredInstallPrompt;
});

export function toggleTheme(lang: Lang): void {
  const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = theme;
  localStorage.setItem('elemamacc-theme', theme);
  showToast(
    theme === 'dark'
      ? lang === 'ar' ? 'تم تفعيل الوضع الليلي' : 'Dark appearance enabled'
      : lang === 'ar' ? 'تم تفعيل الوضع النهاري' : 'Light appearance enabled'
  );
}

export function renderHomeExperience(
  lang: Lang,
  attempts: AttemptRecord[],
  onNavigate: (route: HomeRoute) => void,
  onOpenCv: () => void
): HTMLElement {
  const ar = lang === 'ar';
  const experience = document.createElement('section');
  experience.className = 'dashboard-experience';

  /* Top hero bar: welcome message, progress percentage, and IFRS 18 notice as one horizontal row (100% width) */
  const hero = document.createElement('section');
  hero.className = 'card dashboard-hero';

  const welcome = document.createElement('div');
  welcome.className = 'hero-welcome';
  const welcomeTitle = document.createElement('h2');
  welcomeTitle.textContent = ar ? 'أهلاً بك في ElemamACC' : 'Welcome to ElemamACC';
  const welcomeText = document.createElement('p');
  welcomeText.textContent = ar ? 'تدريب عملي تدرجي بمسار محفوظ محلياً على جهازك.' : 'Practical step-by-step training with progress saved locally on your device.';
  welcome.append(welcomeTitle, welcomeText);

  const examProjects = new Set(
    attempts.filter((attempt) => attempt.mode === 'exam' && attempt.status === 'completed').map((attempt) => attempt.projectId)
  );
  const percent = Math.round((Math.min(examProjects.size, 3) / 3) * 100);
  const progressBox = document.createElement('div');
  progressBox.className = 'hero-progress';
  const progressLabel = document.createElement('p');
  progressLabel.textContent = ar ? `نسبة التقدم: ${percent}%` : `Progress: ${percent}%`;
  const progress = document.createElement('progress');
  progress.max = 3;
  progress.value = Math.min(examProjects.size, 3);
  progress.setAttribute('aria-label', progressLabel.textContent);
  const progressPercent = document.createElement('span');
  progressPercent.className = 'hero-progress-percent';
  progressPercent.textContent = `${percent}%`;
  progressBox.append(progressLabel, progress, progressPercent);

  const ifrsAlert = document.createElement('div');
  ifrsAlert.className = 'hero-ifrs-alert';
  ifrsAlert.setAttribute('role', 'note');
  const ifrsText = document.createElement('p');
  ifrsText.textContent = ar ? 'تنبيه IFRS 18: القوائم المالية تُطبّق وفق IFRS 18' : 'IFRS 18 alert: statements are prepared under IFRS 18';
  ifrsAlert.appendChild(ifrsText);

  hero.append(welcome, progressBox, ifrsAlert);
  experience.appendChild(hero);

  const createIcon = (d: string) => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', '20');
    svg.setAttribute('height', '20');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.style.flexShrink = '0';
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', d);
    svg.appendChild(path);
    return svg;
  };

    const icons = {
    dashboard: 'M3 3h7v7H3z M14 3h7v7h-7z M14 14h7v7h-7z M3 14h7v7H3z',
    reference: 'M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z',
    erp: 'M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z',
    cv: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
    library: 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20 M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z M8 7h8 M8 11h6',
    analysis: 'M18 20V10 M12 20V4 M6 20v-6 M3 20h18',
    feasibility: 'M12 2v20 M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6',
    ai: 'M12 2a4 4 0 0 1 4 4v2h2a4 4 0 0 1 4 4v4a4 4 0 0 1-4 4h-2v2a4 4 0 0 1-8 0v-2H6a4 4 0 0 1-4-4v-4a4 4 0 0 1 4-4h2V6a4 4 0 0 1 4-4z M9 13h.01 M15 13h.01',
    readiness: 'M22 11.08V12a10 10 0 1 1-5.93-9.14 M22 4L12 14.01l-3-3',
    about: 'M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2z M12 16v-4 M12 8h.01'
  };

  const createCard = (titleText: string, descText: string, iconPath: string, route: HomeRoute | 'cv', isPrimary = false, isCv = false) => {
    const card = document.createElement('div');
    card.className = `card bento-card ${isCv ? 'cv-promo bento-cv' : ''}`;
    card.appendChild(createIcon(iconPath));
    const h3 = document.createElement('h3');
    h3.textContent = titleText;
    card.appendChild(h3);
    const p = document.createElement('p');
    p.textContent = descText;
    card.appendChild(p);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `btn ${isPrimary ? 'btn-primary' : ''}`;
    btn.appendChild(createIcon(iconPath));
    const span = document.createElement('span');
    span.textContent = ar ? 'فتح' : 'Open';
    btn.appendChild(span);
    btn.onclick = () => {
      if (isCv) {
        location.hash = '#cv';
        onOpenCv();
      } else {
        onNavigate(route as HomeRoute);
      }
    };
    card.appendChild(btn);
    return card;
  };

  experience.append(
    createCard(ar ? 'الأدوات الشاملة' : 'All Tools & ERP', ar ? 'ERP، الضرائب، الزكاة، الخزينة والتدقيق' : 'ERP, Tax, Zakat, Treasury & Audit', icons.erp, 'erp'),
    (() => { const c = createCard(ar ? 'الذكاء الاصطناعي' : 'Applied AI', ar ? 'دليل المنصات ومكتبة الأوامر المحاسبية' : 'AI tools & prompt library', icons.ai, 'library'); c.querySelector('button')!.onclick = () => { localStorage.setItem('elemamacc-library-tab', 'careerTools'); localStorage.setItem('elemamacc-career-tab', 'ai'); onNavigate('library'); }; return c; })(),
    createCard(ar ? 'الأنشطة التسعة' : '9 Activities', ar ? 'مشاريع التدريب والاختبارات العملية' : 'Training projects & exams', icons.dashboard, 'dashboard', true),
    createCard(ar ? 'الأكاديمية' : 'Academy', ar ? 'المعايير الدولية والمراجع المحاسبية' : 'International standards', icons.reference, 'reference'),
    createCard(ar ? 'دراسة الجدوى' : 'Feasibility', ar ? 'أداة التدفقات النقدية والجدوى' : 'Cash flow & feasibility tool', icons.feasibility, 'feasibility'),
    createCard(ar ? 'السيرة الذاتية' : 'Your CV', ar ? 'أنشئ سيرة ذاتية محلياً' : 'Create CV locally', icons.cv, 'about', false, true),
    createCard(ar ? 'المكتبة' : 'Library', ar ? 'مستندات ومعايير المحاسبة' : 'IFRS documents', icons.library, 'library'),
    createCard(ar ? 'التحليل المالي' : 'Financial Analysis', ar ? 'نسب وتحليلات القوائم' : 'Financial ratios', icons.analysis, 'analysis'),
    createCard(ar ? 'مساري الوظيفي' : 'Career Path', ar ? 'تقييم الجاهزية المهنية' : 'Readiness assessment', icons.readiness, 'readiness'),
    createCard(ar ? 'التثبيت والمعلومات' : 'Install & Info', ar ? 'معلومات التطبيق وخيارات التثبيت' : 'App info & install', icons.about, 'about')
  );

  return experience;
}



export function openInstallDialog(lang: Lang): void {
  const ar = lang === 'ar';
  const agent = navigator.userAgent.toLocaleLowerCase();
  const platform = /android/.test(agent)
    ? 'android'
    : /iphone|ipad|ipod/.test(agent)
      ? 'ios'
      : /windows/.test(agent)
        ? 'windows'
        : /macintosh|mac os/.test(agent)
          ? 'macos'
          : 'other';
  const instructions: Record<string, string> = {
    android: ar
      ? 'في Chrome افتح قائمة المتصفح واختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».'
      : 'In Chrome, open the browser menu and choose “Install app” or “Add to Home screen”.',
    ios: ar
      ? 'في Safari اضغط «مشاركة»، ثم «إضافة إلى الشاشة الرئيسية».'
      : 'In Safari, tap Share, then “Add to Home Screen”.',
    windows: ar
      ? 'في Edge أو Chrome افتح قائمة المتصفح واختر «تثبيت هذا الموقع كتطبيق».'
      : 'In Edge or Chrome, open the browser menu and choose “Install this site as an app”.',
    macos: ar
      ? 'في Safari اختر «ملف» ثم «إضافة إلى Dock». وفي Chrome أو Edge استخدم خيار التثبيت من القائمة.'
      : 'In Safari, choose File then “Add to Dock”. In Chrome or Edge, use the install option in the menu.',
    other: ar
      ? 'افتح قائمة المتصفح وابحث عن «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».'
      : 'Open your browser menu and look for “Install app” or “Add to Home screen”.'
  };
  const dialog = document.createElement('dialog');
  dialog.className = 'install-dialog';
  const title = document.createElement('h2');
  title.textContent = ar ? 'تحميل التطبيق 📲' : 'Install the app 📲';
  const guide = document.createElement('p');
  guide.textContent = instructions[platform] ?? instructions.other ?? '';
  const offline = document.createElement('p');
  offline.textContent = ar
    ? 'بعد فتح التطبيق، نزّل محتوى المكتبة من قسم الأكاديمية لاستخدامه دون اتصال.'
    : 'After opening the app, download the library from Academy to use it offline.';
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'btn';
  close.textContent = ar ? 'إغلاق' : 'Close';
  close.onclick = () => dialog.close();
  dialog.append(title, guide, offline);
  if (deferredInstallPrompt) {
    const install = document.createElement('button');
    install.type = 'button';
    install.className = 'btn btn-primary';
    install.textContent = ar ? 'تثبيت الآن' : 'Install now';
    install.onclick = async () => {
      const prompt = deferredInstallPrompt;
      if (!prompt) return;
      await prompt.prompt();
      await prompt.userChoice;
      deferredInstallPrompt = null;
      dialog.close();
    };
    dialog.appendChild(install);
  }
  dialog.appendChild(close);
  document.body.appendChild(dialog);
  dialog.addEventListener('close', () => dialog.remove(), { once: true });
  dialog.showModal();
}
