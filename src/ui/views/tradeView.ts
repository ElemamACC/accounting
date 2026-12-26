import { settleForeignCurrencyPart } from '../../domain/fx.js';
import { calculatePayroll } from '../../domain/payroll.js';
import { calculateLetterOfCreditCost } from '../../domain/trade.js';
import type { Lang } from '../../domain/types.js';

export function renderTradeView(lang: Lang, onBack: () => void): HTMLElement {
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
  const card = document.createElement('section');
  card.className = 'card';
  card.innerHTML = `
    <h3>${ar ? 'تكلفة الاعتماد المستندي (دون رسوم التمويل والتعديل)' : 'Letter of credit inventory cost (excluding financing and correction fees)'}</h3>
    <p>${ar ? 'تكلفة المخزون' : 'Inventory cost'}: ${lc.inventoryCostMinor} • ${ar ? 'للوحدة' : 'per unit'}: ${lc.unitCostMinor}</p>
    <h3>IAS 21</h3>
    <p>${ar ? 'أثر تسوية 400 USD جزئياً' : 'Realized effect on partial settlement of USD 400'}: ${fx.realizedGainOrLossMinor}</p>
    <h3>${ar ? 'الرواتب — نسب افتراضية للتدريب' : 'Payroll — assumed training rates'}</h3>
    <p>${ar ? 'الصافي' : 'Net pay'}: ${payroll.netPayMinor} • ${ar ? 'تكلفة المنشأة' : 'Employer cost'}: ${payroll.totalEmployerCostMinor}</p>
    <small>${ar ? 'فتح الاعتماد وحده لا يثبت المخزون أو التزام المورد. الهامش النقدي أصل مقيد افتراضي للتدريب.' : 'Opening an LC alone does not recognize inventory or supplier liability. Cash margin is a training-assumed restricted asset.'}</small>
  `;
  container.append(back, title, card);
  return container;
}
