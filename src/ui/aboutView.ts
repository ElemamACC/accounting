import type { Lang } from '../domain/types.js';

export const PLATFORM_AUDIT_META = {
  appName: 'ElemamACC — Interactive Accounting Trainer PWA',
  version: '1.0.0',
  contentReviewedAt: '2026-12-24',
  standards: ['IFRS 18 (Effective 1 Jan 2027)', 'IAS 7', 'AAOIFI FAS 9'],
  licenses: [
    { name: 'ajv', version: '8.17.1', license: 'MIT' },
    { name: 'idb', version: '8.0.4', license: 'ISC' },
    { name: 'vite', version: '6.0.3 (dev)', license: 'MIT' },
    { name: 'vite-plugin-pwa', version: '2.0.0 (dev)', license: 'MIT' },
    { name: 'vitest', version: '2.1.8 (dev)', license: 'MIT' }
  ]
};

export function renderAboutAndInstallView(lang: Lang, onBack: () => void): HTMLElement {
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
  titleWrap.innerHTML = `
    <h2 style="margin:0;">${lang === 'ar' ? 'حول المنصة ودليل التثبيت والأمان' : 'About, Install Guide & Privacy'}</h2>
    <p style="margin:0.25rem 0 0; color:var(--muted); font-size:0.88rem;">
      ${
        lang === 'ar'
          ? `الإصدار ${PLATFORM_AUDIT_META.version} • تاريخ مراجعة المحتوى المحاسبي: ${PLATFORM_AUDIT_META.contentReviewedAt}`
          : `Version ${PLATFORM_AUDIT_META.version} • Accounting Content Reviewed: ${PLATFORM_AUDIT_META.contentReviewedAt}`
      }
    </p>
  `;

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
  policyCard.innerHTML = `
    <h3 style="margin-top:0; color:var(--primary);">${lang === 'ar' ? '1. طبيعة التقييم والخصوصية' : '1. Self-Assessment Nature & Privacy'}</h3>
    <div class="feedback-box" style="margin-top:0; margin-bottom:0.85rem;">
      <strong>${
        lang === 'ar'
          ? 'تقييم ذاتي تدريبي وليس شهادة مهنية: جميع الدرجات والمستويات المعروضة في المنصة تهدف للتدريب والتقييم الذاتي فقط، ولا تُعد شهادة أكاديمية أو اعتماداً مهنياً.'
          : 'Training Self-Assessment, Not a Certificate: All scores and proficiency levels are for personal training and self-assessment only, and do not constitute an academic degree or professional certification.'
      }</strong>
    </div>
    <ul style="margin:0; padding-inline-start:1.25rem; line-height:1.8;">
      <li><strong>${lang === 'ar' ? 'الخصوصية الكاملة (Zero-Server):' : 'Complete Privacy (Zero-Server):'}</strong> ${
        lang === 'ar'
          ? 'لا يتطلب التطبيق تسجيل دخول أو إنشاء حساب، ولا تُرسل محاولاتك أو بياناتك إلى أي خادم خارجي؛ كل تقدمك محفوظ محلياً داخل متصفح جهازك (IndexedDB / Cache Storage).'
          : 'No login or account required. Your attempts and data are never transmitted to any external server; all progress stays locally on your device (IndexedDB / Cache Storage).'
      }</li>
      <li><strong>${lang === 'ar' ? 'تاريخ مراجعة المحتوى:' : 'Content Review Date:'}</strong> ${PLATFORM_AUDIT_META.contentReviewedAt} (${PLATFORM_AUDIT_META.standards.join(' • ')}).</li>
      <li><strong>${lang === 'ar' ? 'تنويه تغيير العملة والخانات:' : 'Currency & Decimal Display Note:'}</strong> ${
        lang === 'ar'
          ? 'تغيير اسم العملة في الواجهة يغيّر الرمز المعروض فقط دون تحويل سعر صرف، وتغيير الخانات يغيّر العرض دون تقريب.'
          : 'Changing display currency updates the currency label only without exchange-rate conversion, and decimal settings affect display without rounding.'
      }</li>
    </ul>
  `;
  container.appendChild(policyCard);

  // 2. Install Instructions (Android & iPhone)
  const installCard = document.createElement('div');
  installCard.className = 'card';
  installCard.innerHTML = `
    <h3 style="margin-top:0; color:var(--primary);">${lang === 'ar' ? '2. تعليمات التثبيت للعمل دون إنترنت (PWA)' : '2. Offline Installation Guide (PWA)'}</h3>
    <div class="grid-2">
      <div class="doc-box" style="margin:0;">
        <strong>🤖 ${lang === 'ar' ? 'أندرويد (Google Chrome):' : 'Android (Google Chrome):'}</strong>
        <ol style="margin:0.5rem 0 0; padding-inline-start:1.25rem; font-size:0.9rem;">
          <li>${lang === 'ar' ? 'افتح رابط المنصة في متصفح Chrome وانتظر اكتمال التحميل الأول.' : 'Open the platform URL in Chrome and wait for initial load.'}</li>
          <li>${lang === 'ar' ? 'اضغط على قائمة النقاط الثلاث (⋮) في أعلى المتصفح.' : 'Tap the three-dots menu (⋮) at the top corner.'}</li>
          <li>${lang === 'ar' ? 'اختر «تثبيت التطبيق» (Install App) أو «الإضافة إلى الشاشة الرئيسية».' : 'Select "Install App" or "Add to Home screen".'}</li>
          <li>${lang === 'ar' ? 'افتح الأيقونة من شاشتك الرئيسية وسيعمل التطبيق بالكامل أوفلاين.' : 'Launch the icon from your home screen to run 100% offline.'}</li>
        </ol>
      </div>
      <div class="doc-box" style="margin:0;">
        <strong>🍎 ${lang === 'ar' ? 'آيفون وآيباد (Apple Safari):' : 'iPhone & iPad (Apple Safari):'}</strong>
        <ol style="margin:0.5rem 0 0; padding-inline-start:1.25rem; font-size:0.9rem;">
          <li>${lang === 'ar' ? 'افتح رابط المنصة في متصفح Safari حصراً.' : 'Open the platform URL specifically in Safari.'}</li>
          <li>${lang === 'ar' ? 'اضغط على زر المشاركة (مربع يخرج منه سهم لأعلى) في أسفل الشاشة.' : 'Tap the Share button (square with upward arrow) at the bottom.'}</li>
          <li>${lang === 'ar' ? 'مرر للأسفل واختر «إضافة إلى الصفحة الرئيسية» (Add to Home Screen).' : 'Scroll down and tap "Add to Home Screen".'}</li>
          <li>${lang === 'ar' ? 'اضغط «إضافة» (Add) لتثبيت المنصة والعمل بها دون إنترنت.' : 'Tap "Add" to install and use offline anytime.'}</li>
        </ol>
      </div>
    </div>
  `;
  container.appendChild(installCard);

  // 3. Licenses & Rollback Procedure
  const techCard = document.createElement('div');
  techCard.className = 'card';
  techCard.innerHTML = `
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
  `;
  container.appendChild(techCard);

  return container;
}
