import { safeHtml } from '../safeHtml.js';
import { calculateFinancialRatios, calculateHorizontalAnalysis, calculateVerticalAnalysis } from '../../domain/ratios.js';
import type { Lang } from '../../domain/types.js';

export function renderAnalysisView(lang: Lang, onBack: () => void): HTMLElement {
  const ar = lang === 'ar';
  const container = document.createElement('main');
  container.className = 'container';
  const back = document.createElement('button');
  back.className = 'btn'; back.style.minHeight = '44px'; back.textContent = ar ? 'العودة للأدوات' : 'Back to tools'; back.onclick = onBack;
  const title = document.createElement('h2'); title.textContent = ar ? 'حاسبة التحليل المالي التفاعلية' : 'Interactive Financial Analysis';
  const card = document.createElement('section'); card.className = 'card';
  const vals = { ca: 100000, inv: 30000, cl: 50000, tl: 80000, eq: 120000, rev: 200000, cogs: 120000, np: 20000, ta: 300000, prior: 100000, curr: 125000 };
  const labels: [keyof typeof vals, string, string][] = [
    ['ca','الأصول المتداولة','Current Assets'],['inv','المخزون','Inventory'],['cl','الالتزامات المتداولة','Current Liabilities'],
    ['tl','إجمالي الالتزامات','Total Liabilities'],['eq','حقوق الملكية','Equity'],['rev','الإيرادات','Revenue'],
    ['cogs','تكلفة المبيعات','Cost of Sales'],['np','صافي الربح','Net Profit'],['ta','إجمالي الأصول','Total Assets'],
    ['prior','بند الفترة السابقة (أفقي)','Prior Period (Horizontal)'],['curr','بند الفترة الحالية (أفقي)','Current Period (Horizontal)']
  ];
  const grid = document.createElement('div'); grid.className = 'grid-2';
  for (const [k, lAr, lEn] of labels) {
    const w = document.createElement('label'); w.innerHTML = safeHtml(`<span style="display:block;font-weight:600;font-size:.85rem">${ar ? lAr : lEn}</span>`);
    const i = document.createElement('input'); i.type = 'number'; i.value = String(vals[k]); i.style.minHeight = '44px';
    i.oninput = () => { vals[k] = Math.round(Number(i.value) || 0); draw(); };
    w.appendChild(i); grid.appendChild(w);
  }
  const out = document.createElement('div'); out.className = 'doc-box';
  function draw(): void {
    const r = calculateFinancialRatios({ currentAssetsMinor: vals.ca, inventoryMinor: vals.inv, currentLiabilitiesMinor: vals.cl, totalLiabilitiesMinor: vals.tl, equityMinor: vals.eq, revenueMinor: vals.rev, costOfSalesMinor: vals.cogs, netProfitMinor: vals.np, totalAssetsMinor: vals.ta });
    const h = calculateHorizontalAnalysis(vals.prior, vals.curr);
    const v = calculateVerticalAnalysis(vals.cogs, vals.rev);
    out.innerHTML = safeHtml(`<strong>${ar ? 'النتائج الفورية:' : 'Live Results:'}</strong><p>${ar ? 'النسبة الجارية' : 'Current Ratio'}: <b>${r.currentRatio?.toFixed(2) ?? '—'}</b> • ${ar ? 'السريعة' : 'Quick'}: <b>${r.quickRatio?.toFixed(2) ?? '—'}</b> • ${ar ? 'الديون/الملكية' : 'D/E'}: <b>${r.debtToEquity?.toFixed(2) ?? '—'}</b></p><p>${ar ? 'هامش مجمل الربح' : 'Gross Margin'}: <b>${r.grossMarginPercent?.toFixed(2) ?? '—'}%</b> • ${ar ? 'صافي الربح' : 'Net Margin'}: <b>${r.netMarginPercent?.toFixed(2) ?? '—'}%</b> • ROA: <b>${r.returnOnAssetsPercent?.toFixed(2) ?? '—'}%</b></p><p>${ar ? 'التغير الأفقي' : 'Horizontal'}: <b>${h.varianceMinor} (${h.variancePercent?.toFixed(2) ?? '—'}%)</b> • ${ar ? 'التحليل الرأسي (التكلفة/الإيراد)' : 'Vertical'}: <b>${v?.toFixed(2) ?? '—'}%</b></p>`);
  }
  draw(); card.append(grid, out); container.append(back, title, card); return container;
}