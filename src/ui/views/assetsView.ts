import '../print.css';
import {
  assessImpairment,
  calculateDisposalResult,
  doubleDecliningBalanceSchedule
} from '../../domain/fixedAssets.js';
import type { Lang } from '../../domain/types.js';

export function renderAssetsView(lang: Lang, onBack: () => void): HTMLElement {
  const ar = lang === 'ar';
  const container = document.createElement('main');
  container.className = 'container';
  const back = document.createElement('button');
  back.className = 'btn';
  back.style.minHeight = '44px';
  back.textContent = ar ? 'العودة للأدوات' : 'Back to tools';
  back.onclick = onBack;
  const title = document.createElement('h2');
  title.textContent = ar ? 'سجل الأصول الثابتة' : 'Fixed asset register';
  const card = document.createElement('section');
  card.className = 'card';
  const schedule = doubleDecliningBalanceSchedule({
    costMinor: 10_000_000,
    residualValueMinor: 1_000_000,
    usefulLifeYears: 5
  });
  const impairment = assessImpairment(8_000_000, 6_000_000, 5_500_000);
  const disposal = calculateDisposalResult(7_500_000, 8_000_000);
  card.innerHTML = `
    <h3>${ar ? 'الإهلاك المتناقص المزدوج' : 'Double-declining-balance depreciation'}</h3>
    <p>${schedule.join(' • ')}</p>
    <h3>${ar ? 'اختبار الهبوط (IAS 36)' : 'Impairment test (IAS 36)'}</h3>
    <p>${ar ? 'القيمة القابلة للاسترداد' : 'Recoverable amount'}: ${impairment.recoverableAmountMinor}</p>
    <p>${ar ? 'خسارة الهبوط' : 'Impairment loss'}: ${impairment.impairmentLossMinor}</p>
    <p>${ar ? 'نتيجة الاستبعاد' : 'Disposal result'}: ${disposal.gainOrLossMinor}</p>
    <small>${ar ? 'مثال تدريبي؛ راجع العمر والقيمة المتبقية ومؤشرات الهبوط عند إعداد سجل حقيقي.' : 'Training example; assess useful life, residual value and impairment indicators for actual registers.'}</small>
  `;
  const exportButton = document.createElement('button');
  exportButton.className = 'btn';
  exportButton.style.minHeight = '44px';
  exportButton.textContent = ar ? 'تصدير CSV' : 'Export CSV';
  exportButton.onclick = () => {
    const csv = `\uFEFFAsset,Cost,Residual,Useful life\nPackaging line,10000000,1000000,5`;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'fixed-assets.csv';
    anchor.click();
    URL.revokeObjectURL(url);
  };
  card.appendChild(exportButton);
  container.append(back, title, card);
  return container;
}
