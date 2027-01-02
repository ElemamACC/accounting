import { safeHtml } from '../safeHtml.js';
import { evaluateClosingChecklist } from '../../domain/closing.js';
import {
  calculateWorkingCapitalMetrics,
  forecastCash,
  toCsvUtf8Bom
} from '../../domain/treasury.js';
import type { Lang } from '../../domain/types.js';

export async function renderTreasuryView(lang: Lang, onBack: () => void): Promise<HTMLElement> {
  const ar = lang === 'ar';
  const container = document.createElement('main');
  container.className = 'container';
  const back = document.createElement('button');
  back.className = 'btn';
  back.style.minHeight = '44px';
  back.textContent = ar ? 'العودة للأدوات' : 'Back to tools';
  back.onclick = onBack;
  const title = document.createElement('h2');
  title.textContent = ar ? 'الخزينة ورأس المال العامل' : 'Treasury & working capital';
  const forecast = forecastCash({
    openingCashMinor: 20_000_000,
    minimumCashMinor: 10_000_000,
    periods: [
      { label: ar ? 'الشهر 1' : 'Month 1', receiptsMinor: 50_000_000, paymentsMinor: 65_000_000 },
      { label: ar ? 'الشهر 2' : 'Month 2', receiptsMinor: 45_000_000, paymentsMinor: 58_000_000 },
      { label: ar ? 'الشهر 3' : 'Month 3', receiptsMinor: 70_000_000, paymentsMinor: 50_000_000 }
    ]
  });
  const cycle = calculateWorkingCapitalMetrics({
    annualRevenueMinor: 365_000_000,
    annualCostOfSalesMinor: 219_000_000,
    averageReceivablesMinor: 40_000_000,
    averageInventoryMinor: 30_000_000,
    averagePayablesMinor: 24_000_000,
    annualPurchasesMinor: 219_000_000
  });
  const card = document.createElement('section');
  card.className = 'card';
  const rows = forecast.periods
    .map(
      (period) =>
        `<tr><td>${period.label}</td><td>${period.receiptsMinor}</td><td>${period.paymentsMinor}</td><td>${period.endingCashMinor}</td></tr>`
    )
    .join('');
  card.innerHTML = safeHtml(`
    <h3>${ar ? 'تنبؤ النقد' : 'Cash forecast'}</h3>
    <div style="overflow-x:auto"><table class="journal-table"><thead><tr><th>${ar ? 'الفترة' : 'Period'}</th><th>${ar ? 'المقبوضات' : 'Receipts'}</th><th>${ar ? 'المدفوعات' : 'Payments'}</th><th>${ar ? 'رصيد الختام' : 'Ending cash'}</th></tr></thead><tbody>${rows}</tbody></table></div>
    <p>${ar ? 'أقصى تمويل للحفاظ على الحد الأدنى' : 'Peak funding to preserve minimum cash'}: ${forecast.peakFundingRequiredMinor}</p>
    <h3>${ar ? 'دورة رأس المال العامل (365 يوماً)' : 'Working-capital cycle (365 days)'}</h3>
    <p>DSO: ${cycle.daysSalesOutstanding} • DIO: ${cycle.daysInventoryOutstanding} • DPO: ${cycle.daysPayablesOutstanding} • CCC: ${cycle.cashConversionCycle}</p>
  `);
  const csv = document.createElement('button');
  csv.className = 'btn';
  csv.style.minHeight = '44px';
  csv.textContent = ar ? 'تصدير التنبؤ CSV' : 'Export forecast CSV';
  csv.onclick = () => {
    const rows = [
      ['Period', 'Receipts minor', 'Payments minor', 'Ending cash minor'],
      ...forecast.periods.map((period) => [
        period.label,
        String(period.receiptsMinor),
        String(period.paymentsMinor),
        String(period.endingCashMinor)
      ])
    ];
    const blob = new Blob([toCsvUtf8Bom(rows)], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'cash-forecast.csv';
    anchor.click();
    URL.revokeObjectURL(url);
  };
  card.appendChild(csv);
  const checklistCard = document.createElement('section');
  checklistCard.className = 'card';
  checklistCard.textContent = ar
    ? 'جاري تحميل قائمة الإقفال...'
    : 'Loading the close checklist...';
  const response = await fetch('./content/closing-checklists.json');
  if (!response.ok) {
    throw new Error(`Failed to load closing checklist (${response.status}).`);
  }
  const content = (await response.json()) as {
    disclaimer: { ar: string; en: string };
    monthly: {
      id: string;
      title: { ar: string; en: string };
      action: { ar: string; en: string };
      evidence: { ar: string; en: string };
    }[];
  };
  checklistCard.replaceChildren();
  const checklistTitle = document.createElement('h3');
  checklistTitle.textContent = ar ? 'قائمة الإقفال الشهري' : 'Monthly close checklist';
  const disclaimer = document.createElement('p');
  disclaimer.textContent = content.disclaimer[lang];
  const status = document.createElement('p');
  status.setAttribute('aria-live', 'polite');
  const controls: { id: string; checkbox: HTMLInputElement }[] = [];
  for (const task of content.monthly) {
    const label = document.createElement('label');
    label.style.display = 'flex';
    label.style.alignItems = 'flex-start';
    label.style.gap = '0.5rem';
    label.style.marginBlock = '0.75rem';
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.style.width = '1.25rem';
    checkbox.style.height = '1.25rem';
    checkbox.onchange = () => updateStatus();
    const text = document.createElement('span');
    text.textContent = `${task.title[lang]} — ${task.action[lang]} (${task.evidence[lang]})`;
    label.append(checkbox, text);
    checklistCard.appendChild(label);
    controls.push({ id: task.id, checkbox });
  }
  function updateStatus(): void {
    const result = evaluateClosingChecklist(
      controls.map(({ id, checkbox }) => ({ id, completed: checkbox.checked }))
    );
    status.textContent = result.complete
      ? ar
        ? 'اكتملت جميع الخطوات.'
        : 'All checklist items are complete.'
      : ar
        ? `خطوات متبقية: ${result.incompleteTaskIds.length}`
        : `Steps remaining: ${result.incompleteTaskIds.length}`;
  }
  updateStatus();
  checklistCard.prepend(checklistTitle, disclaimer);
  checklistCard.appendChild(status);
  container.append(back, title, card, checklistCard);
  return container;
}