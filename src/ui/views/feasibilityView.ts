import { safeHtml } from '../safeHtml.js';
import { estimateFeasibility, type FeasibilityInput } from '../../domain/feasibility.js';
import type { Lang } from '../../domain/types.js';

export async function renderFeasibilityView(lang: Lang, onBack: () => void): Promise<HTMLElement> {
  const ar = lang === 'ar';
  const container = document.createElement('main'); container.className = 'container';
  const back = document.createElement('button'); back.className = 'btn'; back.style.minHeight = '44px'; back.textContent = ar ? 'العودة للأدوات' : 'Back to tools'; back.onclick = onBack;
  const title = document.createElement('h2'); title.textContent = ar ? 'مختبر دراسات الجدوى التفاعلي' : 'Interactive Feasibility Study Lab';
  const card = document.createElement('section'); card.className = 'card';
  container.append(back, title, card);

  const res = await fetch('./content/feasibility-01.json');
  const content = (await res.json()) as { title: { ar: string; en: string }; assumptions: { ar: string; en: string }; project: FeasibilityInput };
  const p = structuredClone(content.project);
  const grid = document.createElement('div'); grid.className = 'grid-2';
  const controls: [keyof FeasibilityInput, string, string, number][] = [
    ['sellingPriceMinor','سعر بيع الوحدة (LYD)','Unit Selling Price',1000],
    ['variableCostPerUnitMinor','التكلفة المتغيرة للوحدة (LYD)','Variable Cost/Unit',1000],
    ['annualFixedCashCostsMinor','التكاليف الثابتة السنوية (LYD)','Annual Fixed Costs',1000],
    ['taxRatePercent','معدل الضريبة % (افتراضي)','Tax Rate % (Assumed)',1]
  ];
  for (const [k, lAr, lEn, mult] of controls) {
    const w = document.createElement('label'); w.innerHTML = safeHtml(`<span style="display:block;font-weight:600;font-size:.85rem">${ar ? lAr : lEn}</span>`);
    const i = document.createElement('input'); i.type = 'number'; i.value = String((p[k] as number) / mult); i.style.minHeight = '44px';
    i.oninput = () => { (p[k] as number) = Math.max(0, Math.round((Number(i.value) || 0) * mult)); draw(); };
    w.appendChild(i); grid.appendChild(w);
  }
  const out = document.createElement('div');
  function draw(): void {
    const safeP = { ...p, sellingPriceMinor: Math.max(p.sellingPriceMinor, p.variableCostPerUnitMinor), taxRatePercent: Math.min(100, p.taxRatePercent) };
    const est = estimateFeasibility(safeP);
    out.innerHTML = safeHtml(`<p><strong>${ar ? 'الاستثمار المبدئي:' : 'Initial Investment:'}</strong> ${(est.initialInvestmentMinor / 1000).toFixed(3)} LYD</p><table class="journal-table"><thead><tr><th>${ar ? 'السيناريو' : 'Scenario'}</th><th>${ar ? 'الوحدات' : 'Units'}</th><th>${ar ? 'التدفق التشغيلي السنوي (LYD)' : 'Annual Operating Cash Flow'}</th></tr></thead><tbody>${est.scenarios.map(s => `<tr><td>${s.name}</td><td>${s.units}</td><td><strong>${(s.annualOperatingCashFlowMinor / 1000).toFixed(3)}</strong></td></tr>`).join('')}</tbody></table>`);
  }
  draw(); card.append(grid, out); return container;
}