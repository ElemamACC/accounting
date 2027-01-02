import { safeHtml } from '../safeHtml.js';
import { calculateInvestmentMetrics } from '../../domain/finance.js';
import { measureLease } from '../../domain/leases.js';
import type { Lang } from '../../domain/types.js';

export function renderToolboxView(lang: Lang, onBack: () => void): HTMLElement {
  const ar = lang === 'ar';
  const container = document.createElement('main'); container.className = 'container';
  const back = document.createElement('button'); back.className = 'btn'; back.style.minHeight = '44px'; back.textContent = ar ? 'العودة للأدوات' : 'Back to tools'; back.onclick = onBack;
  const title = document.createElement('h2'); title.textContent = ar ? 'حاسبة عقود الإيجار (IFRS 16) والتقييم الاستثماري' : 'Interactive IFRS 16 Lease & Investment Appraisal';
  const card = document.createElement('section'); card.className = 'card';
  const v = { pay: 12000, lRate: 10, years: 3, inv: 120000, cf: 35600, nYears: 5, dRate: 12 };
  const fields: [keyof typeof v, string, string][] = [
    ['pay','دفعة الإيجار السنوية (LYD)','Annual Lease Payment'],['lRate','معدل خصم الإيجار %','Lease Discount Rate %'],['years','مدة عقد الإيجار (سنوات)','Lease Term (Years)'],
    ['inv','الاستثمار المبدئي (LYD)','Initial Investment'],['cf','التدفق النقدي السنوي المتوقع','Annual Cash Inflow'],['nYears','عمر المشروع (سنوات)','Project Years'],['dRate','معدل الخصم الاستثماري %','Discount Rate %']
  ];
  const grid = document.createElement('div'); grid.className = 'grid-2';
  for (const [k, lAr, lEn] of fields) {
    const w = document.createElement('label'); w.innerHTML = safeHtml(`<span style="display:block;font-weight:600;font-size:.85rem">${ar ? lAr : lEn}</span>`);
    const i = document.createElement('input'); i.type = 'number'; i.value = String(v[k]); i.style.minHeight = '44px';
    i.oninput = () => { v[k] = Math.max(0, Number(i.value) || 0); draw(); };
    w.appendChild(i); grid.appendChild(w);
  }
  const out = document.createElement('div'); out.className = 'doc-box';
  function draw(): void {
    const lease = measureLease({ annualPaymentMinor: Math.round(v.pay * 1000), annualDiscountRateBps: Math.round(v.lRate * 100), termYears: Math.max(1, Math.min(30, Math.round(v.years))) });
    const flows = Array.from({ length: Math.max(1, Math.min(20, Math.round(v.nYears))) }, () => Math.round(v.cf * 1000));
    const m = calculateInvestmentMetrics(Math.max(1000, Math.round(v.inv * 1000)), flows, Math.round(v.dRate * 100));
    out.innerHTML = safeHtml(`<p><strong>IFRS 16:</strong> ${ar ? 'التزام الإيجار وأصل حق الاستخدام:' : 'Lease Liability & ROU Asset:'} <b>${(lease.initialLeaseLiabilityMinor / 1000).toFixed(3)} LYD</b></p><p><strong>NPV:</strong> <b>${(m.netPresentValueMinor / 1000).toFixed(3)} LYD</b> • <strong>IRR:</strong> <b>${m.internalRateOfReturnPercent ?? '—'}%</b> • <strong>PI:</strong> <b>${m.profitabilityIndex ?? '—'}</b></p><p><strong>${ar ? 'فترة الاسترداد:' : 'Payback:'}</strong> <b>${m.paybackYears?.toFixed(2) ?? '—'}</b> • <strong>${ar ? 'الاسترداد المخصوم:' : 'Discounted:'}</strong> <b>${m.discountedPaybackYears?.toFixed(2) ?? '—'}</b></p>`);
  }
  draw(); card.append(grid, out); container.append(back, title, card); return container;
}