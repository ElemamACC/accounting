import { safeHtml } from '../safeHtml.js';
import {
  classifyAccountingChange,
  classifySubsequentEvent,
  scoreAuditHunt
} from '../../domain/auditHunt.js';
import {
  assessSegregationOfDuties,
  evaluateThreeWayMatch
} from '../../domain/controls.js';
import type { Lang } from '../../domain/types.js';

export async function renderAuditView(lang: Lang, onBack: () => void): Promise<HTMLElement> {
  const ar = lang === 'ar';
  const container = document.createElement('main');
  container.className = 'container';
  const back = document.createElement('button');
  back.className = 'btn';
  back.style.minHeight = '44px';
  back.textContent = ar ? 'العودة للتدريب' : 'Back to training';
  back.onclick = onBack;
  const title = document.createElement('h2');
  title.textContent = ar ? 'تحدي التدقيق والرقابة' : 'Audit & controls challenge';
  const card = document.createElement('section');
  card.className = 'card';
  card.textContent = ar ? 'جاري تحميل حالة التدقيق...' : 'Loading the audit case...';
  const howToAud = document.createElement('div'); howToAud.className = 'feedback-box'; howToAud.innerHTML = safeHtml(ar ? '<strong>🧭 كيف تبدأ في تحدي التدقيق:</strong> ① افحص المؤشرات المشبوهة في ميزان المراجعة وحدد ما يستدعي التحقيق • ② اضغط (تحقق من الاختيارات) • ③ راجع قواعد فصل المهام والمطابقة الثلاثية أدناه.' : '<strong>🧭 How to Start:</strong> ① Select suspicious audit indicators • ② Click Check selections • ③ Review segregation of duties & three-way match controls.'); container.append(back, title, howToAud, card);

  const [huntResponse, controlsResponse] = await Promise.all([
    fetch('./content/audit-hunt-01.json'),
    fetch('./content/forensic-controls.json')
  ]);
  if (!huntResponse.ok || !controlsResponse.ok) {
    throw new Error('Failed to load audit and controls content.');
  }
  const hunt = (await huntResponse.json()) as {
    disclaimer: { ar: string; en: string };
    trialBalance: { account: { ar: string; en: string }; debitMinor: number; creditMinor: number }[];
    findings: { id: string; severity: 'high' | 'medium' | 'low'; label: { ar: string; en: string }; expectedAction: { ar: string; en: string } }[];
  };
  const controls = (await controlsResponse.json()) as {
    disclaimer: { ar: string; en: string };
    ias8: { ar: string; en: string };
    ias10: { ar: string; en: string };
    procureToPay: { ar: string[]; en: string[] };
    cashCycle: { ar: string[]; en: string[] };
  };
  card.replaceChildren();
  const disclaimer = document.createElement('p');
  disclaimer.textContent = hunt.disclaimer[lang];
  const fieldset = document.createElement('fieldset');
  const legend = document.createElement('legend');
  legend.textContent = ar ? 'اختر المؤشرات التي ستتابعها' : 'Select indicators for follow-up';
  fieldset.appendChild(legend);
  const checkboxes: HTMLInputElement[] = [];
  for (const finding of hunt.findings) {
    const label = document.createElement('label');
    label.style.display = 'flex';
    label.style.alignItems = 'center';
    label.style.gap = '0.5rem';
    label.style.minHeight = '44px';
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.value = finding.id;
    checkbox.style.width = '1.25rem';
    checkbox.style.height = '1.25rem';
    label.append(checkbox, document.createTextNode(finding.label[lang]));
    fieldset.appendChild(label);
    checkboxes.push(checkbox);
  }
  const score = document.createElement('p');
  score.setAttribute('aria-live', 'polite');
  const gradeButton = document.createElement('button');
  gradeButton.className = 'btn btn-primary';
  gradeButton.style.minHeight = '44px';
  gradeButton.textContent = ar ? 'تحقق من الاختيارات' : 'Check selections';
  gradeButton.onclick = () => {
    const result = scoreAuditHunt(
      checkboxes.filter((input) => input.checked).map((input) => input.value),
      hunt.findings.map(({ id, severity }) => ({ id, severity, description: '' }))
    );
    score.textContent = `${ar ? 'النقاط' : 'Score'}: ${result.scorePercent}% — ${
      ar ? 'النتيجة مؤشر يتطلب متابعة وليس إثباتاً.' : 'Findings are indicators requiring follow-up, not proof.'
    }`;
  };
  card.append(disclaimer, fieldset, gradeButton, score);

  const guide = document.createElement('section');
  guide.className = 'card';
  const segregation = assessSegregationOfDuties({
    initiator: 'staff A',
    approver: 'staff B',
    payer: 'staff C',
    reconciler: 'staff D'
  });
  const match = evaluateThreeWayMatch({
    purchaseOrderQuantity: 100,
    receivedQuantity: 100,
    invoiceQuantity: 100,
    purchaseOrderUnitPriceMinor: 5_000,
    invoiceUnitPriceMinor: 5_000
  });
  guide.innerHTML = safeHtml(`<h3>${ar ? 'الرقابة الداخلية والحوكمة' : 'Internal controls & governance'}</h3>
    <p>${controls.disclaimer[lang]}</p>
    <p>${ar ? 'فصل المهام' : 'Segregation of duties'}: ${segregation.independent ? (ar ? 'مستقل' : 'Independent') : (ar ? 'تعارض' : 'Conflict')}</p>
    <p>${ar ? 'المطابقة الثلاثية' : 'Three-way match'}: ${match.matched ? (ar ? 'مطابقة' : 'Matched') : (ar ? 'استثناء' : 'Exception')}</p>
    <h3>IAS 8</h3><p>${controls.ias8[lang]}</p>
    <h3>IAS 10</h3><p>${controls.ias10[lang]}</p>
    <p>${ar ? 'خطأ الفترة السابقة:' : 'Prior-period error:'} ${classifyAccountingChange('prior_period_error')}</p>
    <p>${ar ? 'حدث بعد التقرير يؤكد حالة قائمة:' : 'Post-reporting event confirms an existing condition:'} ${classifySubsequentEvent(true)}</p>`);
  const controlsHeading = document.createElement('h4');
  controlsHeading.textContent = ar ? 'دورة المشتريات والنقد' : 'Procurement and cash cycle controls';
  guide.prepend(controlsHeading);
  for (const entry of [...controls.procureToPay[lang], ...controls.cashCycle[lang]]) {
    const p = document.createElement('p');
    p.textContent = entry;
    guide.appendChild(p);
  }
  container.appendChild(guide);
  return container;
}