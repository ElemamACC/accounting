import { safeHtml } from '../safeHtml.js';
import '../print.css';
import { assessImpairment, calculateDisposalResult, doubleDecliningBalanceSchedule, straightLineSchedule } from '../../domain/fixedAssets.js';
import type { Lang } from '../../domain/types.js';

export function renderAssetsView(lang: Lang, onBack: () => void): HTMLElement {
  const ar = lang === 'ar';
  const container = document.createElement('main'); container.className = 'container';
  const back = document.createElement('button'); back.className = 'btn'; back.style.minHeight = '44px'; back.textContent = ar ? 'العودة للأدوات' : 'Back to tools'; back.onclick = onBack;
  const title = document.createElement('h2'); title.textContent = ar ? 'حاسبة سجل الأصول الثابتة والهبوط (IAS 16 & IAS 36)' : 'Interactive Fixed Assets & Impairment';
  const card = document.createElement('section'); card.className = 'card';
  const v = { cost: 10000, res: 1000, life: 5, carry: 8000, viu: 6000, fvlcd: 5500, proc: 7500 };
  const fields: [keyof typeof v, string, string][] = [
    ['cost','تكلفة الأصل (LYD)','Asset Cost'],['res','القيمة المتبقية (خردة)','Residual Value'],['life','العمر الإنتاجي (سنوات)','Useful Life (Years)'],
    ['carry','القيمة الدفترية للاختبار','Carrying Amount'],['viu','قيمة الاستخدام (VIU)','Value in Use'],['fvlcd','القيمة العادلة ناقص البيع','Fair Value Less Costs'],['proc','متحصلات الاستبعاد/البيع','Disposal Proceeds']
  ];
  const grid = document.createElement('div'); grid.className = 'grid-2';
  for (const [k, lAr, lEn] of fields) {
    const w = document.createElement('label'); w.innerHTML = safeHtml(`<span style="display:block;font-weight:600;font-size:.85rem">${ar ? lAr : lEn}</span>`);
    const i = document.createElement('input'); i.type = 'number'; i.value = String(v[k]); i.style.minHeight = '44px';
    i.oninput = () => { v[k] = Math.max(0, Math.round(Number(i.value) || 0)); draw(); };
    w.appendChild(i); grid.appendChild(w);
  }
  const out = document.createElement('div'); out.className = 'doc-box';
  function draw(): void {
    const life = Math.max(1, Math.min(50, v.life));
    const res = Math.min(v.res, v.cost);
    const sl = straightLineSchedule({ costMinor: v.cost * 1000, residualValueMinor: res * 1000, usefulLifeYears: life }).map(x => (x / 1000).toFixed(3));
    const ddb = doubleDecliningBalanceSchedule({ costMinor: v.cost * 1000, residualValueMinor: res * 1000, usefulLifeYears: life }).map(x => (x / 1000).toFixed(3));
    const imp = assessImpairment(v.carry * 1000, v.viu * 1000, v.fvlcd * 1000);
    const disp = calculateDisposalResult(v.proc * 1000, v.carry * 1000);
    out.innerHTML = safeHtml(`<p><strong>${ar ? 'القسط الثابت:' : 'Straight-Line:'}</strong> ${sl.join(' • ')}</p><p><strong>${ar ? 'المتناقص المزدوج:' : 'Double-Declining:'}</strong> ${ddb.join(' • ')}</p><p><strong>IAS 36:</strong> ${ar ? 'القابل للاسترداد' : 'Recoverable'} = <b>${(imp.recoverableAmountMinor / 1000).toFixed(3)}</b> • ${ar ? 'خسارة الهبوط' : 'Impairment Loss'} = <b>${(imp.impairmentLossMinor / 1000).toFixed(3)}</b></p><p><strong>${ar ? 'ربح/خسارة الاستبعاد:' : 'Disposal Gain/Loss:'}</strong> <b>${(disp.gainOrLossMinor / 1000).toFixed(3)} LYD</b></p>`);
  }
  draw(); card.append(grid, out); container.append(back, title, card); return container;
}