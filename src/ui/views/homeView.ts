import { showToast } from '../components/toast.js';
import type { AttemptRecord, Lang } from '../../domain/types.js';
import './home.css';

interface DeferredInstallPrompt extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

type HomeRoute =
  | 'dashboard' | 'reference' | 'archive' | 'erp' | 'packages' | 'about'
  | 'managerial' | 'analysis' | 'feasibility' | 'assets' | 'toolbox'
  | 'treasury' | 'trade' | 'audit' | 'readiness' | 'library' | 'practice'
  | 'sectors' | 'cv';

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

export function renderDrawer(
  lang: Lang,
  activeRoute: HomeRoute,
  hasActiveAttempt: boolean,
  onNavigate: (route: HomeRoute) => void,
  onExport: () => void,
  onImport: () => void
): HTMLElement {
  const ar = lang === 'ar';
  const drawer = document.createElement('nav');
  drawer.setAttribute('aria-label', ar ? 'القائمة الرئيسية' : 'Main navigation');
  const routes: { route: HomeRoute; ar: string; en: string }[] = [
    { route: 'dashboard', ar: 'التدريب والمشاريع', en: 'Practice projects' },
    { route: 'reference', ar: 'تعلّم (المرجع)', en: 'Learn (Reference)' },
    { route: 'archive', ar: 'مختبر الأرشفة وقوالب Excel', en: 'Archive Lab & Excel' },
    { route: 'erp', ar: 'ERP والضريبة والزكاة', en: 'ERP, VAT & Zakat' },
    { route: 'managerial', ar: 'المحاسبة الإدارية', en: 'Managerial accounting' },
    { route: 'analysis', ar: 'التحليل المالي', en: 'Financial analysis' },
    { route: 'feasibility', ar: 'مختبر الجدوى', en: 'Feasibility lab' },
    { route: 'assets', ar: 'الأصول الثابتة', en: 'Fixed assets' },
    { route: 'toolbox', ar: 'صندوق الأدوات', en: 'Finance toolbox' },
    { route: 'treasury', ar: 'الخزينة والإقفال', en: 'Treasury & close' },
    { route: 'trade', ar: 'الاعتمادات والعملات', en: 'Trade & FX' },
    { route: 'audit', ar: 'التدقيق والرقابة', en: 'Audit & controls' },
    { route: 'packages', ar: 'الحزم والتحديثات', en: 'Packages & Updates' },
    { route: 'about', ar: 'حول والتثبيت', en: 'About & Install' },
    { route: 'readiness', ar: 'الجاهزية والأدوار', en: 'Readiness & roles' },
    { route: 'library', ar: 'المكتبة المرجعية', en: 'Reference library' },
    { route: 'practice', ar: 'تدريب ميداني ومقابلات', en: 'Field practice & interviews' },
    { route: 'sectors', ar: 'حالات القطاعات', en: 'Sector cases' },
    { route: 'cv', ar: 'منشئ السيرة الذاتية', en: 'CV builder' }
  ];
  for (const item of routes) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `btn ${activeRoute === item.route ? 'btn-primary' : ''}`;
    button.textContent = item[lang];
    button.onclick = () => onNavigate(
      activeRoute === item.route && item.route !== 'dashboard' ? 'dashboard' : item.route
    );
    drawer.appendChild(button);
  }
  if (hasActiveAttempt || activeRoute !== 'dashboard') {
    const home = document.createElement('button');
    home.type = 'button';
    home.className = 'btn';
    home.textContent = ar ? 'الرئيسية' : 'Home';
    home.onclick = () => onNavigate('dashboard');
    drawer.appendChild(home);
  }
  const exportButton = document.createElement('button');
  exportButton.type = 'button';
  exportButton.className = 'btn';
  exportButton.textContent = ar ? 'تصدير نسخة احتياطية' : 'Export backup';
  exportButton.onclick = onExport;
  const importButton = document.createElement('button');
  importButton.type = 'button';
  importButton.className = 'btn';
  importButton.textContent = ar ? 'استيراد نسخة احتياطية' : 'Import backup';
  importButton.onclick = onImport;
  drawer.append(exportButton, importButton);
  const guide = document.createElement('a');
  guide.className = 'btn';
  guide.href = './trainee-guide.html';
  guide.target = '_blank';
  guide.rel = 'noopener noreferrer';
  guide.textContent = ar ? 'دليل المتدرب' : 'Trainee Guide';
  drawer.appendChild(guide);
  return drawer;
}

export function renderHomeExperience(
  lang: Lang,
  attempts: AttemptRecord[],
  announcement: string | null,
  onOpenCv: () => void
): HTMLElement {
  const ar = lang === 'ar';
  const experience = document.createElement('section');
  experience.className = 'dashboard-experience';
  const hero = document.createElement('section');
  hero.className = 'card dashboard-hero';
  const heroCopy = document.createElement('div');
  const title = document.createElement('h2');
  title.textContent = ar ? 'ابدأ مسارك المحاسبي' : 'Start your accounting path';
  const description = document.createElement('p');
  description.textContent = ar
    ? 'تدريب عملي تدريجي، ومسار إنجاز محفوظ محلياً على جهازك.'
    : 'Practical step-by-step training with progress saved locally on your device.';
  const examProjects = new Set(
    attempts.filter((attempt) => attempt.mode === 'exam' && attempt.status === 'completed')
      .map((attempt) => attempt.projectId)
  );
  const progressLabel = document.createElement('p');
  progressLabel.textContent = ar
    ? `تقدم الاختبارات الأساسية: ${examProjects.size} من 3 مشاريع`
    : `Core exam progress: ${examProjects.size} of 3 projects`;
  const progress = document.createElement('progress');
  progress.max = 3;
  progress.value = Math.min(examProjects.size, 3);
  progress.setAttribute('aria-label', progressLabel.textContent);
  const ifrsNotice = document.createElement('p');
  ifrsNotice.className = 'dashboard-ifrs-notice';
  ifrsNotice.textContent = announcement ?? (ar
    ? 'تنبيه: يبدأ سريان IFRS 18 للفترات التي تبدأ في 1 يناير 2027 أو بعده.'
    : 'Notice: IFRS 18 applies to periods beginning on or after 1 January 2027.');
  heroCopy.append(title, description, progressLabel, progress, ifrsNotice);
  hero.appendChild(heroCopy);

  const cv = document.createElement('section');
  cv.className = 'card cv-promo';
  const cvTitle = document.createElement('h3');
  cvTitle.textContent = ar ? 'سيرتك الذاتية' : 'Your CV';
  const cvText = document.createElement('p');
  cvText.textContent = ar
    ? 'أنشئ سيرة ذاتية محلياً دون تسجيل دخول.'
    : 'Create a CV locally, with no sign-in.';
  const cvButton = document.createElement('button');
  cvButton.type = 'button';
  cvButton.className = 'btn';
  cvButton.textContent = ar ? 'فتح المنشئ' : 'Open builder';
  cvButton.onclick = onOpenCv;
  cv.append(cvTitle, cvText, cvButton);
  experience.append(hero, cv);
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
