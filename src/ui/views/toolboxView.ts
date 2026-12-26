import { calculateInvestmentMetrics } from '../../domain/finance.js';
import { measureLease } from '../../domain/leases.js';
import type { Lang } from '../../domain/types.js';

export function renderToolboxView(lang: Lang, onBack: () => void): HTMLElement {
  const ar = lang === 'ar';
  const container = document.createElement('main');
  container.className = 'container';
  const back = document.createElement('button');
  back.className = 'btn';
  back.style.minHeight = '44px';
  back.textContent = ar ? 'العودة للأدوات' : 'Back to tools';
  back.onclick = onBack;
  const title = document.createElement('h2');
  title.textContent = ar ? 'صندوق الأدوات المالية' : 'Finance toolbox';
  const lease = measureLease({
    annualPaymentMinor: 12_000_000,
    annualDiscountRateBps: 1_000,
    termYears: 3
  });
  const investment = calculateInvestmentMetrics(
    120_000_000,
    [35_600_000, 35_600_000, 35_600_000, 35_600_000, 65_600_000],
    1_200
  );
  const card = document.createElement('section');
  card.className = 'card';
  card.innerHTML = `
    <h3>IFRS 16</h3>
    <p>${ar ? 'التزام الإيجار الأولي (12,000 سنوياً، 3 سنوات، 10%)' : 'Initial lease liability (12,000 yearly, 3 years, 10%)'}: ${lease.initialLeaseLiabilityMinor}</p>
    <h3>${ar ? 'مقاييس التقييم الاستثماري' : 'Investment appraisal metrics'}</h3>
    <p>NPV: ${investment.netPresentValueMinor} • IRR: ${investment.internalRateOfReturnPercent}% • PI: ${investment.profitabilityIndex}</p>
    <p>${ar ? 'الاسترداد' : 'Payback'}: ${investment.paybackYears?.toFixed(2)} • ${ar ? 'المخصوم' : 'Discounted'}: ${investment.discountedPaybackYears?.toFixed(2)}</p>
    <small>${ar ? 'المبالغ بوحدات LYD الصغرى. نسب الضريبة والخصم في أمثلة التدريب افتراضية.' : 'Amounts are LYD minor units. Tax and discount rates in training examples are assumed.'}</small>
  `;
  container.append(back, title, card);
  return container;
}
