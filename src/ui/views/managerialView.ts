import { safeHtml } from '../safeHtml.js';
import { calculateBreakEven, calculateMaterialVariances, compareMakeOrBuy } from '../../domain/managerial.js';
import type { Lang } from '../../domain/types.js';

function numInput(label: string, val: number): [HTMLLabelElement, HTMLInputElement] {
  const w = document.createElement('label'); w.style.cssText = 'display:grid;gap:.25rem;font-size:.85rem;font-weight:600'; w.textContent = label;
  const i = document.createElement('input'); i.type = 'number'; i.min = '0'; i.step = '1'; i.value = String(val); i.style.minHeight = '44px';
  w.appendChild(i); return [w, i];
}

export function renderManagerialView(lang: Lang, onBack: () => void): HTMLElement {
  const ar = lang === 'ar';
  const container = document.createElement('main'); container.className = 'container';
  const back = document.createElement('button'); back.className = 'btn'; back.style.minHeight = '44px'; back.textContent = ar ? 'العودة للأدوات' : 'Back to tools'; back.onclick = onBack;
  const title = document.createElement('h2'); title.textContent = ar ? 'حاسبات المحاسبة الإدارية والتكاليف التفاعلية' : 'Interactive Managerial & Costing Calculators';
  const guide = document.createElement('div'); guide.className = 'feedback-box';
  guide.innerHTML = safeHtml(ar ? '<strong>🧭 كيف تبدأ هنا:</strong> ① احسب نقطة التعادل بالوحدات والإيراد • ② قارن بين التصنيع الداخلي أو الشراء من مورد • ③ حلل انحرافات سعر وكمية المواد المعيارية والفعلية.' : '<strong>🧭 How to Start:</strong> ① Compute Break-Even • ② Compare Make vs Buy • ③ Analyze Material Price & Quantity Variances.');
  container.append(back, title, guide);

  const c1 = document.createElement('section'); c1.className = 'card';
  c1.innerHTML = safeHtml(`<h3>${ar ? '1. تحليل نقطة التعادل (Break-Even)' : '1. Break-Even Analysis'}</h3>`);
  const g1 = document.createElement('div'); g1.className = 'grid-2';
  const [fW, fI] = numInput(ar ? 'التكاليف الثابتة (وحدة صغرى)' : 'Fixed costs (minor units)', 60_000_000);
  const [pW, pI] = numInput(ar ? 'سعر البيع للوحدة' : 'Selling price/unit', 50_000);
  const [vW, vI] = numInput(ar ? 'التكلفة المتغيرة للوحدة' : 'Variable cost/unit', 30_000);
  const r1 = document.createElement('div'); r1.className = 'doc-box';
  const calc1 = () => {
    try { const o = calculateBreakEven({ fixedCostsMinor: Number(fI.value), sellingPriceMinor: Number(pI.value), variableCostPerUnitMinor: Number(vI.value) }); r1.innerHTML = safeHtml(ar ? `هامش المساهمة: <b>${o.contributionPerUnitMinor}</b> • وحدات التعادل: <b>${o.breakEvenUnits}</b> • إيراد التعادل: <b>${o.breakEvenRevenueMinor}</b>` : `Contribution: <b>${o.contributionPerUnitMinor}</b> • Break-even units: <b>${o.breakEvenUnits}</b> • Revenue: <b>${o.breakEvenRevenueMinor}</b>`); }
    catch (e) { r1.textContent = e instanceof Error ? e.message : 'Invalid'; }
  };
  [fI, pI, vI].forEach(x => x.oninput = calc1); calc1(); g1.append(fW, pW, vW); c1.append(g1, r1);

  const c2 = document.createElement('section'); c2.className = 'card';
  c2.innerHTML = safeHtml(`<h3>${ar ? '2. قرار الصنع أم الشراء (Make vs Buy)' : '2. Make vs Buy Decision'}</h3>`);
  const g2 = document.createElement('div'); g2.className = 'grid-2';
  const [uW, uI] = numInput(ar ? 'عدد الوحدات المطلوبة' : 'Required units', 5_000);
  const [vmW, vmI] = numInput(ar ? 'التكلفة المتغيرة للتصنيع/وحدة' : 'Variable mfg cost/unit', 30_000);
  const [afW, afI] = numInput(ar ? 'التكاليف الثابتة المتجنبة' : 'Avoidable fixed costs', 20_000_000);
  const [ppW, ppI] = numInput(ar ? 'سعر الشراء الخارجي/وحدة' : 'External purchase price/unit', 36_000);
  const r2 = document.createElement('div'); r2.className = 'doc-box';
  const calc2 = () => {
    try { const m = compareMakeOrBuy({ units: Number(uI.value), variableManufacturingCostPerUnitMinor: Number(vmI.value), avoidableFixedManufacturingCostsMinor: Number(afI.value), purchasePricePerUnitMinor: Number(ppI.value) }); r2.innerHTML = safeHtml(ar ? `تكلفة الصنع: <b>${m.makeCostMinor}</b> • تكلفة الشراء: <b>${m.buyCostMinor}</b> • القرار الأوفر: <b>${m.preferred === 'make' ? 'التصنيع الداخلي' : 'الشراء الخارجي'}</b> (وفر: <b>${Math.abs(m.savingsMinor)}</b>)` : `Make: <b>${m.makeCostMinor}</b> • Buy: <b>${m.buyCostMinor}</b> • Recommended: <b>${m.preferred.toUpperCase()}</b> (Savings: <b>${Math.abs(m.savingsMinor)}</b>)`); }
    catch (e) { r2.textContent = e instanceof Error ? e.message : 'Invalid'; }
  };
  [uI, vmI, afI, ppI].forEach(x => x.oninput = calc2); calc2(); g2.append(uW, vmW, afW, ppW); c2.append(g2, r2);

  const c3 = document.createElement('section'); c3.className = 'card';
  c3.innerHTML = safeHtml(`<h3>${ar ? '3. تحليل انحرافات المواد (السعر والكمية)' : '3. Material Price & Quantity Variances'}</h3>`);
  const g3 = document.createElement('div'); g3.className = 'grid-2';
  const [sqW, sqI] = numInput(ar ? 'الكمية المعيارية' : 'Standard quantity', 2_000);
  const [spW, spI] = numInput(ar ? 'السعر المعياري' : 'Standard price', 10_000);
  const [aqW, aqI] = numInput(ar ? 'الكمية الفعلية' : 'Actual quantity', 2_100);
  const [apW, apI] = numInput(ar ? 'السعر الفعلي' : 'Actual price', 10_500);
  const r3 = document.createElement('div'); r3.className = 'doc-box';
  const calc3 = () => {
    try { const v = calculateMaterialVariances({ standardQuantity: Number(sqI.value), standardPriceMinor: Number(spI.value), actualQuantity: Number(aqI.value), actualPriceMinor: Number(apI.value) }); r3.innerHTML = safeHtml(ar ? `انحراف السعر: <b>${v.priceVarianceMinor}</b> (${v.priceFavorable ? 'ملائم' : 'غير ملائم'}) • انحراف الكمية: <b>${v.quantityVarianceMinor}</b> (${v.quantityFavorable ? 'ملائم' : 'غير ملائم'})` : `Price variance: <b>${v.priceVarianceMinor}</b> (${v.priceFavorable ? 'Favorable' : 'Unfavorable'}) • Quantity variance: <b>${v.quantityVarianceMinor}</b> (${v.quantityFavorable ? 'Favorable' : 'Unfavorable'})`); }
    catch (e) { r3.textContent = e instanceof Error ? e.message : 'Invalid'; }
  };
  [sqI, spI, aqI, apI].forEach(x => x.oninput = calc3); calc3(); g3.append(sqW, spW, aqW, apW); c3.append(g3, r3);

  container.append(c1, c2, c3); return container;
}