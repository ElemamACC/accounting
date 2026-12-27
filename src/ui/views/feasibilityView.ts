import { estimateFeasibility, type FeasibilityInput } from '../../domain/feasibility.js';
import type { Lang } from '../../domain/types.js';

export async function renderFeasibilityView(
  lang: Lang,
  onBack: () => void
): Promise<HTMLElement> {
  const ar = lang === 'ar';
  const container = document.createElement('main');
  container.className = 'container';
  const back = document.createElement('button');
  back.className = 'btn';
  back.style.minHeight = '44px';
  back.textContent = ar ? 'العودة للأدوات' : 'Back to tools';
  back.onclick = onBack;
  const title = document.createElement('h2');
  title.textContent = ar ? 'مختبر دراسات الجدوى' : 'Feasibility study lab';
  const card = document.createElement('section');
  card.className = 'card';
  card.textContent = ar ? 'جاري تحميل حالة التدريب...' : 'Loading the training case...';
  container.append(back, title, card);

  const response = await fetch('./content/feasibility-01.json');
  if (!response.ok) {
    throw new Error(`Failed to load feasibility content (${response.status}).`);
  }
  const content = (await response.json()) as {
    title: { ar: string; en: string };
    assumptions: { ar: string; en: string };
    project: FeasibilityInput;
  };
  const estimate = estimateFeasibility(content.project);
  card.replaceChildren();
  const heading = document.createElement('h3');
  heading.textContent = content.title[lang];
  const note = document.createElement('p');
  note.textContent = content.assumptions[lang];
  card.append(heading, note);
  const table = document.createElement('table');
  table.className = 'journal-table';
  const head = document.createElement('thead');
  head.innerHTML = `<tr><th>${ar ? 'السيناريو' : 'Scenario'}</th><th>${ar ? 'الوحدات' : 'Units'}</th><th>${ar ? 'التدفق التشغيلي السنوي' : 'Annual operating cash flow'}</th></tr>`;
  const body = document.createElement('tbody');
  for (const scenario of estimate.scenarios) {
    const row = document.createElement('tr');
    const name = document.createElement('td');
    name.textContent = scenario.name;
    const units = document.createElement('td');
    units.textContent = String(scenario.units);
    const cashflow = document.createElement('td');
    cashflow.textContent = String(scenario.annualOperatingCashFlowMinor);
    row.append(name, units, cashflow);
    body.appendChild(row);
  }
  table.append(head, body);
  const investment = document.createElement('p');
  investment.textContent = `${ar ? 'الاستثمار المبدئي' : 'Initial investment'}: ${estimate.initialInvestmentMinor}`;
  card.append(table, investment);
  return container;
}
