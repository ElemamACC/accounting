import { safeHtml } from '../safeHtml.js';
import type { Lang } from '../../domain/types.js';
import { calculateCustomsOutcome } from '../../domain/sectors/customs.js';
import { formatMoney } from '../../i18n/strings.js';

export function renderCustomsDeclarationForm(lang: Lang): HTMLElement {
  const ar = lang === 'ar';
  const wrap = document.createElement('div');
  const vals: Record<string, string> = {
    declNo: 'DEC-2027-014', port: ar ? 'ميناء مصراتة البحري' : 'Misrata Seaport',
    src: ar ? 'نشرة مصرف ليبيا المركزي (افتراضي للتدريب)' : 'CBL Bulletin (Training Assumption)',
    date: '2027-01-15', goods: '10000', freight: '800', ins: '200', rate: '5.000',
    duty: '10', srv: '1', storage: '1200', unload: '750', adv: '10000', fee: '1500'
  };
  const card = document.createElement('section');
  card.className = 'card';
  card.innerHTML = safeHtml(`<h3 style="margin:0;color:var(--primary)">${ar ? 'نموذج الإقرار الجمركي التفاعلي (IFRS 15)' : 'Interactive Customs Declaration (IFRS 15)'}</h3><p style="font-size:.85rem;color:var(--muted)">${ar ? 'أداة تعليمية وليست إقراراً رسمياً. المكتب وكيل في الرسوم (تُخصم من العهدة) والأتعاب فقط إيراد.' : 'Educational tool only. Office is an agent for duties (deducted from advance); fees only are revenue.'}</p>`);
  const grid = document.createElement('div');
  grid.className = 'grid-2';
  const fields: [string, string, string, string][] = [
    ['declNo', 'رقم البيان الجمركي', 'Declaration #', 'text'], ['port', 'المنفذ الجمركي', 'Port', 'text'],
    ['src', 'مصدر سعر الصرف', 'Rate Source', 'text'], ['date', 'تاريخ السعر', 'Rate Date', 'date'],
    ['goods', 'البضاعة (أجنبي)', 'Goods (Foreign)', 'number'], ['freight', 'الشحن (أجنبي)', 'Freight (Foreign)', 'number'],
    ['ins', 'التأمين (أجنبي)', 'Insurance (Foreign)', 'number'], ['rate', 'سعر الصرف (LYD)', 'FX Rate (LYD)', 'number'],
    ['duty', 'الرسم الجمركي % (افتراضي)', 'Duty % (Assumed)', 'number'], ['srv', 'رسم الخدمات % (افتراضي)', 'Service Fee %', 'number'],
    ['storage', 'أرضيات الميناء (LYD)', 'Port Storage (LYD)', 'number'], ['unload', 'التفريغ (LYD)', 'Unloading (LYD)', 'number'],
    ['adv', 'العهدة المستلمة (LYD)', 'Client Advance (LYD)', 'number'], ['fee', 'أتعاب المكتب (LYD)', 'Brokerage Fee (LYD)', 'number']
  ];
  for (const [k, lAr, lEn, t] of fields) {
    const b = document.createElement('div');
    b.innerHTML = safeHtml(`<label style="display:block;font-weight:600;font-size:.83rem">${ar ? lAr : lEn}</label>`);
    const i = document.createElement('input');
    i.type = t; i.value = vals[k]!; i.style.minHeight = '44px';
    if (t === 'number') { i.inputMode = 'decimal'; i.step = 'any'; }
    i.oninput = () => { vals[k] = i.value; draw(); };
    b.appendChild(i); grid.appendChild(b);
  }
  const out = document.createElement('div');
  const pBtn = document.createElement('button');
  pBtn.type = 'button'; pBtn.className = 'btn btn-primary'; pBtn.style.minHeight = '44px';
  pBtn.textContent = ar ? '🖨️ طباعة كشف التسوية والفاتورة' : '🖨️ Print Settlement & Invoice';
  pBtn.onclick = () => window.print();
  card.append(grid, out, pBtn);

  function draw(): void {
    const cif = Math.round(((+vals.goods! || 0) + (+vals.freight! || 0) + (+vals.ins! || 0)) * (+vals.rate! || 0) * 1000);
    const stor = Math.max(0, Math.round(((+vals.storage! || 0) + (+vals.unload! || 0)) * 1000));
    const adv = Math.max(0, Math.round((+vals.adv! || 0) * 1000));
    const fee = Math.max(0, Math.round((+vals.fee! || 0) * 1000));
    const r = calculateCustomsOutcome({
      cifValueMinor: Math.max(0, cif),
      customsDutyRateBps: Math.min(10000, Math.max(0, Math.round((+vals.duty! || 0) * 100))),
      serviceFeeRateBps: Math.min(10000, Math.max(0, Math.round((+vals.srv! || 0) * 100))),
      portStorageMinor: stor, clientAdvanceMinor: adv, brokerageFeeMinor: fee
    });
    const remLbl = r.remainingAdvanceMinor >= 0 ? (ar ? 'يُرد للعميل:' : 'Refundable to Client:') : (ar ? 'ذمة على العميل:' : 'Due from Client:');
    out.innerHTML = safeHtml(`<div class="doc-box"><table class="journal-table"><tbody>
      <tr><td>CIF</td><td>${formatMoney(cif, 3, 'LYD', lang)}</td></tr>
      <tr><td>${ar ? 'الرسم الجمركي' : 'Customs Duty'}</td><td>${formatMoney(r.customsDutyMinor, 3, 'LYD', lang)}</td></tr>
      <tr><td>${ar ? 'رسم الخدمات' : 'Service Fee'}</td><td>${formatMoney(r.serviceFeeMinor, 3, 'LYD', lang)}</td></tr>
      <tr><td>${ar ? 'أرضيات وتفريغ' : 'Storage & Unloading'}</td><td>${formatMoney(stor, 3, 'LYD', lang)}</td></tr>
      <tr><td><strong>${ar ? 'إجمالي المسدد عن العميل' : 'Total Paid on Behalf'}</strong></td><td><strong>${formatMoney(r.totalDisbursementsMinor, 3, 'LYD', lang)}</strong></td></tr>
      <tr><td><strong>${ar ? 'أتعاب المكتب (إيراد)' : 'Office Fee (Revenue)'}</strong></td><td><strong>${formatMoney(r.netBrokerRevenueMinor, 3, 'LYD', lang)}</strong></td></tr>
      <tr><td><strong>${remLbl}</strong></td><td><strong>${formatMoney(Math.abs(r.remainingAdvanceMinor), 3, 'LYD', lang)}</strong></td></tr>
    </tbody></table></div>`);
  }
  draw(); wrap.appendChild(card); return wrap;
}