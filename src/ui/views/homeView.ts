import { showToast } from '../components/toast.js';
import type { AttemptRecord, Lang } from '../../domain/types.js';
import './home.css';

type HomeRoute =
  | 'dashboard'
  | 'reference'
  | 'library'
  | 'analysis'
  | 'feasibility'
  | 'readiness'
  | 'about';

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
  const search = document.createElement('input');
  search.type = 'search';
  search.className = 'quick-search';
  search.placeholder = ar ? 'بحث سريع عن وحدة أو أداة...' : 'Quick search for a module or tool...';
  search.setAttribute('aria-label', search.placeholder);
  const results = document.createElement('div');
  results.className = 'quick-search-results';
  results.setAttribute('role', 'list');
  const targets: { route: HomeRoute; ar: string; en: string }[] = [
    { route: 'dashboard', ar: 'التدريب والمشاريع', en: 'Practice projects' },
    { route: 'reference', ar: 'الأكاديمية', en: 'Academy' },
    { route: 'library', ar: 'المكتبة والمعايير', en: 'Library and standards' },
    { route: 'analysis', ar: 'التحليل المالي', en: 'Financial analysis' },
    { route: 'feasibility', ar: 'دراسة الجدوى', en: 'Feasibility study' },
    { route: 'readiness', ar: 'مساري الوظيفي', en: 'My career path' },
    { route: 'about', ar: 'التثبيت والمعلومات', en: 'Install and information' }
  ];
  search.oninput = () => {
    const query = search.value.trim().toLocaleLowerCase();
    results.replaceChildren();
    if (!query) return;
    for (const target of targets.filter((item) =>
      `${item.ar} ${item.en}`.toLocaleLowerCase().includes(query)
    )) {
      const result = document.createElement('button');
      result.type = 'button';
      result.className = 'btn';
      result.setAttribute('role', 'listitem');
      result.textContent = target[lang];
      result.onclick = () => onNavigate(target.route);
      results.appendChild(result);
    }
  };
  heroCopy.append(title, description, progressLabel, progress, search, results);
  const heroActions = document.createElement('div');
  const install = document.createElement('button');
  install.type = 'button';
  install.className = 'btn';
  install.style.minHeight = '44px';
  install.textContent = ar ? 'تحميل التطبيق 📲' : 'Install app 📲';
  install.onclick = () => openInstallDialog(lang);
  heroActions.appendChild(install);
  hero.append(heroCopy, heroActions);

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

function openInstallDialog(lang: Lang): void {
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
