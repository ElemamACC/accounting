import type { Lang } from '../../domain/types.js';

export function showWelcomeTour(lang: Lang): void {
  const tourKey = 'elemamacc-welcome-tour-v2';
  try {
    if (localStorage.getItem(tourKey) === 'complete') return;
  } catch (error) {
    console.error('Unable to read welcome-tour preference', error);
  }
  const ar = lang === 'ar';
  const steps = ar
    ? [
        ['ابدأ بالتدريب', 'اختر مشروعاً وجرّب المراحل مع حفظ محلي تلقائي للمسودة.'],
        ['تعلّم وطبّق', 'استخدم الأكاديمية والمكتبة وبنك الحالات والتدريب المنفرد.'],
        ['تابع تقدمك', 'صدّر نسخة JSON محلياً؛ ويمكن لصاحب الموقع تهيئة مزامنة Google Drive اختيارية.']
      ]
    : [
        ['Start practicing', 'Choose a project and work through its stages; drafts are saved locally.'],
        ['Learn and apply', 'Use the academy, library, case bank and standalone practice.'],
        ['Keep your progress', 'Export a local JSON backup; the site owner may configure optional Google Drive sync.']
      ];
  const dialog = document.createElement('dialog');
  dialog.setAttribute('aria-labelledby', 'welcome-tour-title');
  dialog.style.maxWidth = 'min(92vw, 34rem)';
  dialog.style.border = '1px solid var(--border)';
  dialog.style.borderRadius = '0.75rem';
  dialog.style.padding = '1.25rem';
  const title = document.createElement('h2');
  title.id = 'welcome-tour-title';
  const description = document.createElement('p');
  const controls = document.createElement('div');
  controls.style.display = 'flex';
  controls.style.flexWrap = 'wrap';
  controls.style.gap = '0.5rem';
  const next = document.createElement('button');
  next.type = 'button';
  next.className = 'btn btn-primary';
  next.style.minHeight = '44px';
  const skip = document.createElement('button');
  skip.type = 'button';
  skip.className = 'btn';
  skip.style.minHeight = '44px';
  skip.textContent = ar ? 'تخطي الجولة' : 'Skip tour';
  let stepIndex = 0;
  function finish(): void {
    try {
      localStorage.setItem(tourKey, 'complete');
    } catch (error) {
      console.error('Unable to save welcome-tour preference', error);
      description.textContent = ar
        ? 'تعذر حفظ تفضيل الجولة؛ يمكنك إغلاق النافذة.'
        : 'The tour preference could not be saved; you may close this dialog.';
    }
    if (typeof dialog.close === 'function') dialog.close();
    else dialog.removeAttribute('open');
    dialog.remove();
  }
  function showStep(): void {
    const step = steps[stepIndex]!;
    title.textContent = ar ? `جولة البداية ${stepIndex + 1} من 3` : `Welcome tour ${stepIndex + 1} of 3`;
    description.textContent = `${step[0]} — ${step[1]}`;
    next.textContent = stepIndex === steps.length - 1
      ? (ar ? 'ابدأ' : 'Get started')
      : (ar ? 'التالي' : 'Next');
  }
  next.onclick = () => {
    if (stepIndex === steps.length - 1) finish();
    else {
      stepIndex += 1;
      showStep();
    }
  };
  skip.onclick = finish;
  dialog.addEventListener('cancel', finish);
  controls.append(next, skip);
  dialog.append(title, description, controls);
  document.body.appendChild(dialog);
  showStep();
  if (typeof dialog.showModal === 'function') dialog.showModal();
  else dialog.setAttribute('open', '');
}
