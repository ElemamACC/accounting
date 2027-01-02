import { safeHtml } from '../safeHtml.js';
import { discountBill } from '../../domain/banking.js';
import { settleForeignCurrencyPart } from '../../domain/fx.js';
import { calculateGuaranteeCost } from '../../domain/guarantees.js';
import { calculatePayroll } from '../../domain/payroll.js';
import { calculateDeferredTax } from '../../domain/taxRecon.js';
import { calculateLetterOfCreditCost } from '../../domain/trade.js';
import type { Lang } from '../../domain/types.js';

export async function renderTradeView(lang: Lang, onBack: () => void): Promise<HTMLElement> {
  const ar = lang === 'ar';
  const container = document.createElement('main');
  container.className = 'container';
  const back = document.createElement('button');
  back.className = 'btn';
  back.style.minHeight = '44px';
  back.textContent = ar ? 'العودة للأدوات' : 'Back to tools';
  back.onclick = onBack;
  const title = document.createElement('h2');
  title.textContent = ar ? 'التجارة والرواتب والعملات' : 'Trade, payroll & FX';
  const lc = calculateLetterOfCreditCost({
    goodsMinor: 50_000_000,
    freightMinor: 4_000_000,
    insuranceMinor: 1_000_000,
    customsDutiesMinor: 5_000_000,
    directlyAttributableFeesMinor: 0,
    financingCostsMinor: 0,
    correctionFeesMinor: 100_000,
    units: 1_000
  });
  const fx = settleForeignCurrencyPart({
    originalForeignUnits: 1_000,
    settledForeignUnits: 400,
    carryingRateMinorPerForeignUnit: 5_000,
    settlementRateMinorPerForeignUnit: 5_200
  });
  const payroll = calculatePayroll({
    grossPayMinor: 5_000_000,
    employeeContributionBps: 500,
    incomeTaxAfterContributionBps: 1_000,
    employerContributionBps: 1_000
  });
  const guarantee = calculateGuaranteeCost({
    faceValueMinor: 25_000_000,
    cashMarginPercentBps: 1_000,
    annualCommissionPercentBps: 150,
    termMonths: 12
  });
  const note = discountBill(10_000_000, 1_200, 90, true);
  const deferredTax = calculateDeferredTax(
    80_000_000,
    70_000_000,
    2_000,
    true
  );
  const card = document.createElement('section');
  card.className = 'card';
  card.innerHTML = safeHtml(`
    <h3>${ar ? 'تكلفة الاعتماد المستندي (دون رسوم التمويل والتعديل)' : 'Letter of credit inventory cost (excluding financing and correction fees)'}</h3>
    <p>${ar ? 'تكلفة المخزون' : 'Inventory cost'}: ${lc.inventoryCostMinor} • ${ar ? 'للوحدة' : 'per unit'}: ${lc.unitCostMinor}</p>
    <h3>IAS 21</h3>
    <p>${ar ? 'أثر تسوية 400 USD جزئياً' : 'Realized effect on partial settlement of USD 400'}: ${fx.realizedGainOrLossMinor}</p>
    <h3>${ar ? 'الرواتب — نسب افتراضية للتدريب' : 'Payroll — assumed training rates'}</h3>
    <p>${ar ? 'الصافي' : 'Net pay'}: ${payroll.netPayMinor} • ${ar ? 'تكلفة المنشأة' : 'Employer cost'}: ${payroll.totalEmployerCostMinor}</p>
    <h3>${ar ? 'خطابات الضمان' : 'Guarantees'}</h3>
    <p>${ar ? 'الهامش المقيد' : 'Restricted margin'}: ${guarantee.restrictedCashMarginMinor} • ${ar ? 'العمولة الشهرية المقدمة' : 'Monthly prepaid commission'}: ${guarantee.monthlyCommissionMinor}</p>
    <h3>${ar ? 'ورقة قبض مخصومة مع حق الرجوع' : 'Discounted note with recourse'}</h3>
    <p>${ar ? 'الصافي' : 'Proceeds'}: ${note.proceedsMinor} • ${ar ? 'الاقتراض المثبت' : 'Borrowing recognized'}: ${note.borrowingLiabilityMinor}</p>
    <h3>${ar ? 'الضريبة المؤجلة (افتراضية)' : 'Deferred tax (assumed)'}</h3>
    <p>${ar ? 'التزام الضريبة المؤجلة' : 'Deferred tax liability'}: ${deferredTax.deferredTaxLiabilityMinor}</p>
    <small>${ar ? 'فتح الاعتماد وحده لا يثبت المخزون أو التزام المورد. الهامش النقدي أصل مقيد افتراضي للتدريب.' : 'Opening an LC alone does not recognize inventory or supplier liability. Cash margin is a training-assumed restricted asset.'}</small>
  `);
  const response = await fetch('./content/trade-banking.json');
  if (!response.ok) {
    throw new Error(`Failed to load trade and banking content (${response.status}).`);
  }
  const content = (await response.json()) as {
    disclaimer: { ar: string; en: string };
    letterOfCreditCycle: { ar: string; en: string }[];
    guarantees: { ar: string; en: string }[];
    dailyBanking: { ar: string; en: string }[];
    taxExamples: { zakatDisclaimer: { ar: string; en: string } };
  };
  const detail = document.createElement('section');
  detail.className = 'card';
  const disclaimer = document.createElement('p');
  disclaimer.textContent = content.disclaimer[lang];
  detail.appendChild(disclaimer);
  for (const [headingText, entries] of [
    [ar ? 'دورة الاعتماد المستندي' : 'Letter of credit cycle', content.letterOfCreditCycle],
    [ar ? 'خطابات الضمان' : 'Guarantees', content.guarantees],
    [ar ? 'عمليات مصرفية يومية' : 'Daily banking', content.dailyBanking]
  ] as const) {
    const heading = document.createElement('h3');
    heading.textContent = headingText;
    const list = document.createElement('ol');
    for (const entry of entries) {
      const item = document.createElement('li');
      item.textContent = entry[lang];
      list.appendChild(item);
    }
    detail.append(heading, list);
  }
  const zakat = document.createElement('p');
  zakat.textContent = content.taxExamples.zakatDisclaimer[lang];
  detail.appendChild(zakat);
  container.append(back, title, card, detail);
  return container;
}