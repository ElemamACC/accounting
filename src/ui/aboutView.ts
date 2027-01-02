import { safeHtml } from './safeHtml.js';
import type { Lang } from '../domain/types.js';
import type { AppIntegrations } from '../domain/packagesConfig.js';
import { listAttempts } from '../storage/db.js';
import {
  loadGoogleIdentityServices,
  requestGoogleDriveAccessToken,
  syncBackupWithGoogleDrive
} from '../storage/googleDrive.js';

export const PLATFORM_AUDIT_META = {
  appName: 'ElemamACC — Interactive Accounting Trainer PWA',
  version: '2.0.0',
  contentUpdatedAt: '2026-12-26',
  standards: ['IFRS 18 (effective from 1 Jan 2027)', 'IAS 7'],
  licenses: [
    { name: 'ajv', version: '8.20.0', license: 'MIT' },
    { name: 'idb', version: '8.0.4', license: 'ISC' },
    { name: 'vite', version: '6.4.6 (dev)', license: 'MIT' },
    { name: 'vite-plugin-pwa', version: '2.0.0 (dev)', license: 'MIT' },
    { name: 'vitest', version: '2.1.9 (dev)', license: 'MIT' }
  ]
};

export function renderAboutAndInstallView(
  lang: Lang,
  onBack: () => void,
  integrations: AppIntegrations = {
    googleDriveClientId: '',
    cloudflareAnalyticsToken: '',
    feedbackUrl: ''
  },
  onProgressUpdated: () => Promise<void> = () => Promise.resolve()
): HTMLElement {
  const container = document.createElement('div');
  container.className = 'container';

  const topCard = document.createElement('div');
  topCard.className = 'card';
  topCard.style.display = 'flex';
  topCard.style.justifyContent = 'space-between';
  topCard.style.alignItems = 'center';
  topCard.style.flexWrap = 'wrap';
  topCard.style.gap = '0.75rem';

  const titleWrap = document.createElement('div');
  titleWrap.innerHTML = safeHtml(`
    <h2 style="margin:0;">${lang === 'ar' ? 'حول المنصة ودليل التثبيت والأمان' : 'About, Install Guide & Privacy'}</h2>
    <p style="margin:0.25rem 0 0; color:var(--muted); font-size:0.88rem;">
      ${
        lang === 'ar'
          ? `الإصدار ${PLATFORM_AUDIT_META.version} • تحديث المحتوى: ${PLATFORM_AUDIT_META.contentUpdatedAt} • يحتاج المحتوى مراجعة محاسب قبل النشر`
          : `Version ${PLATFORM_AUDIT_META.version} • Content updated: ${PLATFORM_AUDIT_META.contentUpdatedAt} • Accountant review required before publication`
      }
    </p>
  `);

  const backBtn = document.createElement('button');
  backBtn.className = 'btn';
  backBtn.style.minHeight = '44px';
  backBtn.textContent = lang === 'ar' ? '← العودة للرئيسية' : '← Back to Home';
  backBtn.onclick = onBack;

  topCard.append(titleWrap, backBtn);
  container.appendChild(topCard);

  // 1. Self-Assessment Disclaimer & Privacy
  const policyCard = document.createElement('div');
  policyCard.className = 'card';
  policyCard.innerHTML = safeHtml(`
    <h3 style="margin-top:0; color:var(--primary);">${lang === 'ar' ? '1. طبيعة التقييم والخصوصية' : '1. Self-Assessment Nature & Privacy'}</h3>
    <div class="feedback-box" style="margin-top:0; margin-bottom:0.85rem;">
      <strong>${
        lang === 'ar'
          ? 'تقييم ذاتي تدريبي وليس شهادة مهنية: جميع الدرجات والمستويات المعروضة في المنصة تهدف للتدريب والتقييم الذاتي فقط، ولا تُعد شهادة أكاديمية أو اعتماداً مهنياً.'
          : 'Training Self-Assessment, Not a Certificate: All scores and proficiency levels are for personal training and self-assessment only, and do not constitute an academic degree or professional certification.'
      }</strong>
    </div>
    <ul style="margin:0; padding-inline-start:1.25rem; line-height:1.8;">
      <li><strong>${lang === 'ar' ? 'الحفظ المحلي افتراضياً:' : 'Local storage by default:'}</strong> ${
        lang === 'ar'
          ? 'التدريب الفوري لا يتطلب حساباً، ويحفظ التقدم محلياً افتراضياً (IndexedDB / Cache Storage). لا تتم مزامنة المحاولات إلى Google Drive إلا باختيارك وبعد تسجيل الدخول والموافقة؛ وقد يهيئ صاحب الموقع إحصاءات استخدام.'
          : 'Instant practice needs no account and stores progress locally by default (IndexedDB / Cache Storage). Attempts sync to Google Drive only if you choose to sign in and authorize; the site owner may configure usage analytics.'
      }</li>
      <li><strong>${lang === 'ar' ? 'المعايير المشار إليها:' : 'Standards referenced:'}</strong> ${PLATFORM_AUDIT_META.standards.join(' • ')}. ${lang === 'ar' ? 'تحقق من النطاق وتاريخ السريان في المصدر الرسمي.' : 'Verify scope and effective dates against official sources.'}</li>
      <li><strong>${lang === 'ar' ? 'تنويه تغيير العملة والخانات:' : 'Currency & Decimal Display Note:'}</strong> ${
        lang === 'ar'
          ? 'تغيير اسم العملة في الواجهة يغيّر الرمز المعروض فقط دون تحويل سعر صرف، وتغيير الخانات يغيّر العرض دون تقريب.'
          : 'Changing display currency updates the currency label only without exchange-rate conversion, and decimal settings affect display without rounding.'
      }</li>
    </ul>
  `);
  container.appendChild(policyCard);

  const integrationCard = document.createElement('section');
  integrationCard.className = 'card';
  const integrationTitle = document.createElement('h3');
  integrationTitle.textContent = lang === 'ar' ? 'الحفظ والملاحظات' : 'Progress storage and feedback';
  const integrationNote = document.createElement('p');
  integrationNote.textContent = lang === 'ar'
    ? 'الحفظ المحلي هو الافتراضي. مزامنة Google Drive اختيارية وتستخدم مجلد التطبيق الخاص appDataFolder.'
    : 'Local storage is the default. Optional Google Drive sync uses the private appDataFolder.';
  const driveStatus = document.createElement('p');
  driveStatus.setAttribute('role', 'status');
  const driveButton = document.createElement('button');
  driveButton.type = 'button';
  driveButton.className = 'btn';
  driveButton.style.minHeight = '44px';
  driveButton.textContent = lang === 'ar'
    ? 'حفظ التقدم ومزامنته مع Google Drive'
    : 'Save and sync progress with Google Drive';
  driveButton.disabled = !integrations.googleDriveClientId;
  if (!integrations.googleDriveClientId) {
    driveStatus.textContent = lang === 'ar'
      ? 'خيار Google Drive غير مهيأ من صاحب الموقع.'
      : 'Google Drive has not been configured by the site owner.';
  } else {
    void loadGoogleIdentityServices()
      .then(() => { driveButton.disabled = false; })
      .catch((error: unknown) => {
        driveStatus.textContent =
          error instanceof Error ? error.message : 'Google sign-in is unavailable.';
      });
  }
  driveButton.onclick = async () => {
    driveButton.disabled = true;
    driveStatus.textContent = lang === 'ar' ? 'جارٍ فتح تسجيل الدخول...' : 'Opening sign-in...';
    try {
      const token = await requestGoogleDriveAccessToken(integrations.googleDriveClientId);
      const result = await syncBackupWithGoogleDrive(token);
      await onProgressUpdated();
      driveStatus.textContent = lang === 'ar'
        ? `تمت المزامنة. محاولات مستوردة: ${result.importedAttempts}.`
        : `Sync complete. Attempts imported: ${result.importedAttempts}.`;
    } catch (error) {
      driveStatus.textContent =
        error instanceof Error ? error.message : 'Google Drive sync failed.';
    } finally {
      driveButton.disabled = false;
    }
  };

  const feedbackLink = document.createElement('a');
  feedbackLink.className = 'btn';
  feedbackLink.style.minHeight = '44px';
  feedbackLink.textContent = lang === 'ar' ? 'إرسال ملاحظة' : 'Send feedback';
  if (integrations.feedbackUrl) {
    feedbackLink.href = integrations.feedbackUrl;
    feedbackLink.target = '_blank';
    feedbackLink.rel = 'noopener noreferrer';
  } else {
    feedbackLink.href = '#';
    feedbackLink.setAttribute('aria-disabled', 'true');
    feedbackLink.onclick = (event) => {
      event.preventDefault();
      driveStatus.textContent = lang === 'ar'
        ? 'لم يهيئ صاحب الموقع رابط الملاحظات بعد.'
        : 'The site owner has not configured a feedback URL.';
    };
  }

  const achievementButton = document.createElement('button');
  achievementButton.type = 'button';
  achievementButton.className = 'btn btn-primary';
  achievementButton.style.minHeight = '44px';
  achievementButton.textContent = lang === 'ar'
    ? 'إنشاء بطاقة إنجاز قابلة للمشاركة'
    : 'Create a shareable achievement card';
  const achievementHost = document.createElement('div');
  achievementButton.onclick = async () => {
    achievementButton.disabled = true;
    try {
      const attempts = await listAttempts();
      const completed = attempts.filter(
        (attempt) => attempt.status === 'completed' && attempt.finalScore !== null
      );
      const best = completed.reduce(
        (score, attempt) => Math.max(score, attempt.finalScore ?? 0),
        0
      );
      const heading = lang === 'ar' ? 'ملخص إنجازي في التدريب' : 'My training progress';
      const text = lang === 'ar'
        ? `محاولات مكتملة: ${completed.length}؛ أفضل نتيجة: ${best}%. تقييم ذاتي وليس شهادة، ومنصب CFO يتطلب خبرة قيادية وميدانية.`
        : `Completed attempts: ${completed.length}; best score: ${best}%. Self-assessment, not a certificate; CFO work requires leadership and field experience.`;
      const card = document.createElement('article');
      card.className = 'card achievement-card';
      card.setAttribute('aria-label', heading);
      const cardTitle = document.createElement('h3');
      cardTitle.textContent = heading;
      const cardBody = document.createElement('p');
      cardBody.textContent = text;
      const shareStatus = document.createElement('p');
      shareStatus.setAttribute('role', 'status');
      const shareButton = document.createElement('button');
      shareButton.type = 'button';
      shareButton.className = 'btn';
      shareButton.style.minHeight = '44px';
      shareButton.textContent = lang === 'ar' ? 'مشاركة الملخص' : 'Share summary';
      shareButton.onclick = async () => {
        try {
          if (typeof navigator.share === 'function') {
            await navigator.share({ title: heading, text });
            shareStatus.textContent = lang === 'ar' ? 'اكتملت المشاركة.' : 'Shared.';
          } else if (navigator.clipboard) {
            await navigator.clipboard.writeText(text);
            shareStatus.textContent = lang === 'ar' ? 'نُسخ الملخص للمشاركة.' : 'Summary copied for sharing.';
          } else {
            shareStatus.textContent = text;
          }
        } catch (error) {
          shareStatus.textContent =
            error instanceof Error ? error.message : 'Sharing was unavailable.';
        }
      };
      card.append(cardTitle, cardBody, shareButton, shareStatus);
      achievementHost.replaceChildren(card);
    } catch (error) {
      driveStatus.textContent =
        error instanceof Error ? error.message : 'Unable to create achievement summary.';
    } finally {
      achievementButton.disabled = false;
    }
  };
  integrationCard.append(
    integrationTitle,
    integrationNote,
    driveButton,
    driveStatus,
    feedbackLink,
    achievementButton,
    achievementHost
  );
  container.appendChild(integrationCard);

  // 2. Install Instructions (Android & iPhone)
  const installCard = document.createElement('div');
  installCard.className = 'card';
  installCard.innerHTML = safeHtml(`
    <h3 style="margin-top:0; color:var(--primary);">${lang === 'ar' ? '2. تعليمات التثبيت للعمل دون إنترنت (PWA)' : '2. Offline Installation Guide (PWA)'}</h3>
    <div class="grid-2">
      <div class="doc-box" style="margin:0;">
        <strong>🤖 ${lang === 'ar' ? 'أندرويد (Google Chrome):' : 'Android (Google Chrome):'}</strong>
        <ol style="margin:0.5rem 0 0; padding-inline-start:1.25rem; font-size:0.9rem;">
          <li>${lang === 'ar' ? 'افتح رابط المنصة في متصفح Chrome وانتظر اكتمال التحميل الأول.' : 'Open the platform URL in Chrome and wait for initial load.'}</li>
          <li>${lang === 'ar' ? 'اضغط على قائمة النقاط الثلاث (⋮) في أعلى المتصفح.' : 'Tap the three-dots menu (⋮) at the top corner.'}</li>
          <li>${lang === 'ar' ? 'اختر «تثبيت التطبيق» (Install App) أو «الإضافة إلى الشاشة الرئيسية».' : 'Select "Install App" or "Add to Home screen".'}</li>
          <li>${lang === 'ar' ? 'افتح الأيقونة من شاشتك الرئيسية؛ نزّل محتوى المكتبة والمشاريع مسبقاً للعمل بها دون اتصال.' : 'Launch the app and download library content and projects in advance for offline use.'}</li>
        </ol>
      </div>
      <div class="doc-box" style="margin:0;">
        <strong>🍎 ${lang === 'ar' ? 'آيفون وآيباد (Apple Safari):' : 'iPhone & iPad (Apple Safari):'}</strong>
        <ol style="margin:0.5rem 0 0; padding-inline-start:1.25rem; font-size:0.9rem;">
          <li>${lang === 'ar' ? 'افتح رابط المنصة في متصفح Safari حصراً.' : 'Open the platform URL specifically in Safari.'}</li>
          <li>${lang === 'ar' ? 'اضغط على زر المشاركة (مربع يخرج منه سهم لأعلى) في أسفل الشاشة.' : 'Tap the Share button (square with upward arrow) at the bottom.'}</li>
          <li>${lang === 'ar' ? 'مرر للأسفل واختر «إضافة إلى الصفحة الرئيسية» (Add to Home Screen).' : 'Scroll down and tap "Add to Home Screen".'}</li>
          <li>${lang === 'ar' ? 'اضغط «إضافة» (Add)، ثم نزّل محتوى المكتبة والمشاريع قبل الانقطاع عن الإنترنت.' : 'Tap "Add", then download library content and projects before going offline.'}</li>
        </ol>
      </div>
    </div>
  `);
  container.appendChild(installCard);

  // 3. Licenses & Rollback Procedure
  const techCard = document.createElement('div');
  techCard.className = 'card';
  techCard.innerHTML = safeHtml(`
    <h3 style="margin-top:0; color:var(--primary);">${lang === 'ar' ? '3. تراخيص المكتبات وآلية الرجوع لإصدار سابق' : '3. Open-Source Licenses & Rollback Procedure'}</h3>
    <table class="journal-table">
      <thead>
        <tr>
          <th>${lang === 'ar' ? 'المكتبة' : 'Package'}</th>
          <th>${lang === 'ar' ? 'الإصدار' : 'Version'}</th>
          <th>${lang === 'ar' ? 'الترخيص' : 'License'}</th>
        </tr>
      </thead>
      <tbody>
        ${PLATFORM_AUDIT_META.licenses
          .map(
            (l) => `
          <tr>
            <td dir="ltr"><strong>${l.name}</strong></td>
            <td dir="ltr">${l.version}</td>
            <td dir="ltr">${l.license}</td>
          </tr>
        `
          )
          .join('')}
      </tbody>
    </table>
    <div class="doc-box" style="margin-bottom:0;">
      <strong>🔄 ${lang === 'ar' ? 'طريقة الرجوع لإصدار سابق في GitHub Pages:' : 'Rollback Procedure on GitHub Pages:'}</strong>
      <p style="margin:0.4rem 0 0; font-size:0.88rem;">
        ${
          lang === 'ar'
            ? 'كل دفعة مستقرة محفوظة بوسم Git (مثل batch-4a-complete). للرجوع فوراً لأي إصدار سابق: نفّذ git checkout <tag-name> أو git revert <commit-hash> ثم ادفع التحديث إلى فرع main ليعيد GitHub Actions بناء ونشر النسخة السابقة تلقائياً دون مساس ببيانات المستخدمين المخزنة في متصفحاتهم.'
            : 'Every stable milestone is tagged in Git (e.g., batch-4a-complete). To roll back immediately: run git checkout <tag-name> or git revert <commit-hash> and push to main; GitHub Actions automatically rebuilds and redeploys the previous release without affecting user data stored locally in browsers.'
        }
      </p>
    </div>
  `);
  container.appendChild(techCard);

  return container;
}