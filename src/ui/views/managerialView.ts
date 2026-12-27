import {
  calculateBreakEven,
  calculateMaterialVariances,
  compareMakeOrBuy
} from '../../domain/managerial.js';
import type { Lang } from '../../domain/types.js';

function numberField(
  label: string,
  value: number,
  min = 0
): HTMLLabelElement {
  const wrapper = document.createElement('label');
  wrapper.style.display = 'grid';
  wrapper.style.gap = '0.25rem';
  wrapper.textContent = label;
  const input = document.createElement('input');
  input.type = 'number';
  input.min = String(min);
  input.step = '1';
  input.value = String(value);
  wrapper.appendChild(input);
  return wrapper;
}

export function renderManagerialView(lang: Lang, onBack: () => void): HTMLElement {
  const ar = lang === 'ar';
  const container = document.createElement('main');
  container.className = 'container';
  const back = document.createElement('button');
  back.className = 'btn';
  back.style.minHeight = '44px';
  back.textContent = ar ? 'العودة للأدوات' : 'Back to tools';
  back.onclick = onBack;
  const title = document.createElement('h2');
  title.textContent = ar ? 'المحاسبة الإدارية' : 'Managerial accounting';
  container.append(back, title);

  const form = document.createElement('section');
  form.className = 'card';
  const heading = document.createElement('h3');
  heading.textContent = ar ? 'تحليل التعادل' : 'Break-even analysis';
  const fields = [
    numberField(ar ? 'التكاليف الثابتة (وحدة صغرى)' : 'Fixed costs (minor units)', 60_000_000),
    numberField(ar ? 'سعر البيع للوحدة' : 'Selling price per unit', 50_000),
    numberField(ar ? 'التكلفة المتغيرة للوحدة' : 'Variable cost per unit', 30_000)
  ];
  const result = document.createElement('p');
  result.setAttribute('aria-live', 'polite');
  const calculate = document.createElement('button');
  calculate.className = 'btn btn-primary';
  calculate.style.minHeight = '44px';
  calculate.textContent = ar ? 'احسب' : 'Calculate';
  calculate.onclick = () => {
    try {
      const output = calculateBreakEven({
        fixedCostsMinor: Number(fields[0]!.querySelector('input')!.value),
        sellingPriceMinor: Number(fields[1]!.querySelector('input')!.value),
        variableCostPerUnitMinor: Number(fields[2]!.querySelector('input')!.value)
      });
      result.textContent = ar
        ? `هامش المساهمة للوحدة: ${output.contributionPerUnitMinor} • وحدات التعادل: ${output.breakEvenUnits} • الإيراد: ${output.breakEvenRevenueMinor}`
        : `Contribution per unit: ${output.contributionPerUnitMinor} • Break-even units: ${output.breakEvenUnits} • Revenue: ${output.breakEvenRevenueMinor}`;
    } catch (error) {
      result.textContent =
        error instanceof Error ? error.message : 'Invalid input.';
    }
  };
  form.append(heading, ...fields, calculate, result);

  const reference = document.createElement('section');
  reference.className = 'card';
  reference.innerHTML = ar
    ? '<h3>مراجع تطبيقية</h3><p>صنع أم شراء: 5,000 وحدة، تكلفة متغيرة 30، ثابتة متجنبة 20,000، وسعر شراء 36؛ الصنع أوفر بـ10,000.</p><p>انحراف المواد: 2,000 كغ معيارية بسعر 10، و2,100 كغ فعلية بسعر 10.5؛ انحراف السعر 1,050 والكمية 1,000، وكلاهما غير ملائم.</p>'
    : '<h3>Worked references</h3><p>Make or buy: 5,000 units, variable cost 30, avoidable fixed costs 20,000, and purchase price 36; making saves 10,000.</p><p>Materials: standard 2,000 kg at 10, actual 2,100 kg at 10.5; price variance 1,050 and quantity variance 1,000, both unfavorable.</p>';
  const verify = document.createElement('p');
  const makeBuy = compareMakeOrBuy({
    units: 5_000,
    variableManufacturingCostPerUnitMinor: 30_000,
    avoidableFixedManufacturingCostsMinor: 20_000_000,
    purchasePricePerUnitMinor: 36_000
  });
  const variance = calculateMaterialVariances({
    standardQuantity: 2_000,
    standardPriceMinor: 10_000,
    actualQuantity: 2_100,
    actualPriceMinor: 10_500
  });
  verify.textContent = ar
    ? `نتيجة النموذج: وفر الصنع ${makeBuy.savingsMinor} • انحراف السعر ${variance.priceVarianceMinor} • انحراف الكمية ${variance.quantityVarianceMinor}`
    : `Model output: make savings ${makeBuy.savingsMinor} • price variance ${variance.priceVarianceMinor} • quantity variance ${variance.quantityVarianceMinor}`;
  reference.appendChild(verify);
  container.append(form, reference);
  return container;
}
