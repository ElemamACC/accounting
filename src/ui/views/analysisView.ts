import {
  calculateFinancialRatios,
  calculateHorizontalAnalysis,
  calculateVerticalAnalysis
} from '../../domain/ratios.js';
import type { Lang } from '../../domain/types.js';

export function renderAnalysisView(lang: Lang, onBack: () => void): HTMLElement {
  const ar = lang === 'ar';
  const container = document.createElement('main');
  container.className = 'container';
  const back = document.createElement('button');
  back.className = 'btn';
  back.style.minHeight = '44px';
  back.textContent = ar ? 'العودة للأدوات' : 'Back to tools';
  back.onclick = onBack;
  const title = document.createElement('h2');
  title.textContent = ar ? 'التحليل المالي' : 'Financial analysis';

  const ratios = calculateFinancialRatios({
    currentAssetsMinor: 100_000,
    inventoryMinor: 30_000,
    currentLiabilitiesMinor: 50_000,
    totalLiabilitiesMinor: 80_000,
    equityMinor: 120_000,
    revenueMinor: 200_000,
    costOfSalesMinor: 120_000,
    netProfitMinor: 20_000,
    totalAssetsMinor: 300_000
  });
  const horizontal = calculateHorizontalAnalysis(100_000, 125_000);
  const vertical = calculateVerticalAnalysis(80_000, 200_000);
  const card = document.createElement('section');
  card.className = 'card';
  card.innerHTML = `
    <h3>${ar ? 'النسب المالية' : 'Financial ratios'}</h3>
    <p>${ar ? 'النسبة الجارية' : 'Current ratio'}: ${ratios.currentRatio}</p>
    <p>${ar ? 'النسبة السريعة' : 'Quick ratio'}: ${ratios.quickRatio}</p>
    <p>${ar ? 'الالتزامات إلى حقوق الملكية' : 'Debt to equity'}: ${ratios.debtToEquity?.toFixed(2)}</p>
    <p>${ar ? 'هامش مجمل الربح' : 'Gross margin'}: ${ratios.grossMarginPercent?.toFixed(2)}%</p>
    <p>${ar ? 'هامش صافي الربح' : 'Net margin'}: ${ratios.netMarginPercent?.toFixed(2)}%</p>
    <p>${ar ? 'العائد على الأصول' : 'Return on assets'}: ${ratios.returnOnAssetsPercent?.toFixed(2)}%</p>
    <h3>${ar ? 'التحليل الأفقي والرأسي' : 'Horizontal and vertical analysis'}</h3>
    <p>${ar ? 'التغير الأفقي' : 'Horizontal change'}: ${horizontal.varianceMinor} (${horizontal.variancePercent?.toFixed(2)}%)</p>
    <p>${ar ? 'التحليل الرأسي' : 'Vertical analysis'}: ${vertical?.toFixed(2)}%</p>
    <small>${ar ? 'الأمثلة ثابتة للتدريب، والنسب لا تستبدل التفسير حسب نشاط المنشأة.' : 'Fixed training examples; ratios do not replace interpretation in the entity’s business context.'}</small>
  `;
  container.append(back, title, card);
  return container;
}
