import { isSectorCasePackage, type SectorCasePackage } from '../../domain/sectorCases.js';
import type { Lang } from '../../domain/types.js';
import { formatMoney } from '../../i18n/strings.js';

const SECTORS = [
  { id: 'construction', path: './content/project-construction-01.json', ar: 'المقاولات', en: 'Construction' },
  { id: 'restaurant', path: './content/project-restaurant-01.json', ar: 'المطاعم', en: 'Restaurants' },
  { id: 'hotel', path: './content/project-hotel-01.json', ar: 'الفنادق', en: 'Hotels' },
  { id: 'healthcare', path: './content/project-healthcare-01.json', ar: 'الرعاية الصحية', en: 'Healthcare' }
] as const;

export function renderSectorCasesView(lang: Lang, onBack: () => void): HTMLElement {
  const ar = lang === 'ar';
  const container = document.createElement('main');
  container.className = 'container';

  const header = document.createElement('section');
  header.className = 'card';
  const title = document.createElement('h2');
  title.textContent = ar ? 'حالات التدريب القطاعية' : 'Sector practice cases';
  const disclaimer = document.createElement('p');
  disclaimer.textContent = ar
    ? 'دراسة مستقلة للحالات؛ لا تدخل نتائجها في الاختبارات أو تقييم الجاهزية. راجع المعالجة بحسب العقد والوقائع.'
    : 'Standalone case study; results do not affect exams or readiness. Assess treatment against the contract and facts.';
  const backButton = document.createElement('button');
  backButton.type = 'button';
  backButton.className = 'btn';
  backButton.style.minHeight = '44px';
  backButton.textContent = ar ? 'العودة للتدريب' : 'Back to training';
  backButton.onclick = onBack;
  header.append(title, disclaimer, backButton);
  container.appendChild(header);

  const controls = document.createElement('section');
  controls.className = 'card';
  const sectorLabel = document.createElement('label');
  sectorLabel.textContent = ar ? 'النشاط' : 'Sector';
  const sectorSelect = document.createElement('select');
  sectorSelect.setAttribute('aria-label', sectorLabel.textContent);
  for (const sector of SECTORS) {
    const option = document.createElement('option');
    option.value = sector.id;
    option.textContent = ar ? sector.ar : sector.en;
    sectorSelect.appendChild(option);
  }
  sectorLabel.appendChild(sectorSelect);

  const caseLabel = document.createElement('label');
  caseLabel.textContent = ar ? 'الحالة' : 'Case';
  const caseSelect = document.createElement('select');
  caseSelect.setAttribute('aria-label', caseLabel.textContent);
  caseLabel.appendChild(caseSelect);
  controls.append(sectorLabel, caseLabel);
  container.appendChild(controls);

  const status = document.createElement('p');
  status.className = 'feedback-box';
  status.setAttribute('role', 'status');
  container.appendChild(status);

  const caseCard = document.createElement('section');
  caseCard.className = 'card';
  caseCard.hidden = true;
  container.appendChild(caseCard);

  let currentPackage: SectorCasePackage | null = null;
  let requestId = 0;

  function renderSelectedCase(): void {
    if (!currentPackage) return;
    const scenario = currentPackage.cases[Number(caseSelect.value)];
    if (!scenario) return;

    caseCard.replaceChildren();
    const caseTitle = document.createElement('h3');
    caseTitle.textContent = scenario.title[lang];
    const concept = document.createElement('p');
    concept.textContent = scenario.concept[lang];
    const reveal = document.createElement('button');
    reveal.type = 'button';
    reveal.className = 'btn btn-primary';
    reveal.style.minHeight = '44px';
    reveal.textContent = ar ? 'إظهار فكرة الحل والقيود' : 'Reveal solution and entries';

    const solution = document.createElement('div');
    solution.hidden = true;
    for (const [entryIndex, entry] of scenario.journalEntries.entries()) {
      const fieldset = document.createElement('fieldset');
      fieldset.className = 'card';
      const legend = document.createElement('legend');
      legend.textContent = ar ? `القيد ${entryIndex + 1}` : `Entry ${entryIndex + 1}`;
      const table = document.createElement('table');
      table.style.width = '100%';
      table.style.tableLayout = 'fixed';
      table.style.borderCollapse = 'collapse';
      const headerRow = document.createElement('tr');
      for (const label of ar ? ['الحساب', 'مدين', 'دائن'] : ['Account', 'Debit', 'Credit']) {
        const th = document.createElement('th');
        th.scope = 'col';
        th.style.overflowWrap = 'anywhere';
        th.textContent = label;
        headerRow.appendChild(th);
      }
      const thead = document.createElement('thead');
      thead.appendChild(headerRow);
      const tbody = document.createElement('tbody');
      for (const line of entry) {
        const row = document.createElement('tr');
        const account = document.createElement('th');
        account.scope = 'row';
        account.style.overflowWrap = 'anywhere';
        account.textContent = line.account;
        const debit = document.createElement('td');
        debit.style.overflowWrap = 'anywhere';
        debit.textContent =
          line.side === 'debit'
            ? formatMoney(line.amount, currentPackage.currency.minorUnit, currentPackage.currency.code, lang)
            : '—';
        const credit = document.createElement('td');
        credit.style.overflowWrap = 'anywhere';
        credit.textContent =
          line.side === 'credit'
            ? formatMoney(line.amount, currentPackage.currency.minorUnit, currentPackage.currency.code, lang)
            : '—';
        row.append(account, debit, credit);
        tbody.appendChild(row);
      }
      table.append(thead, tbody);
      fieldset.append(legend, table);
      solution.appendChild(fieldset);
    }

    reveal.onclick = () => {
      solution.hidden = !solution.hidden;
      reveal.textContent = solution.hidden
        ? ar
          ? 'إظهار فكرة الحل والقيود'
          : 'Reveal solution and entries'
        : ar
          ? 'إخفاء الحل'
          : 'Hide solution';
    };
    caseCard.append(caseTitle, concept, reveal, solution);
    caseCard.hidden = false;
  }

  async function loadSector(): Promise<void> {
    const sector = SECTORS.find((item) => item.id === sectorSelect.value);
    if (!sector) return;
    const currentRequest = ++requestId;
    currentPackage = null;
    caseCard.hidden = true;
    status.textContent = ar ? 'جارٍ تحميل الحالات...' : 'Loading cases...';
    caseSelect.replaceChildren();

    try {
      const response = await fetch(sector.path);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const raw: unknown = await response.json();
      if (!isSectorCasePackage(raw) || raw.sector !== sector.id) {
        throw new Error('Invalid sector case package or unbalanced journal entry.');
      }
      if (currentRequest !== requestId) return;

      currentPackage = raw;
      raw.cases.forEach((scenario, index) => {
        const option = document.createElement('option');
        option.value = String(index);
        option.textContent = scenario.title[lang];
        caseSelect.appendChild(option);
      });
      status.textContent = ar
        ? `${raw.cases.length} حالات محملة. اختر حالة لقراءة فكرتها ثم اكشف القيود.`
        : `${raw.cases.length} cases loaded. Select one to read its concept and reveal the entries.`;
      renderSelectedCase();
    } catch (error) {
      if (currentRequest !== requestId) return;
      status.textContent = ar
        ? `تعذر تحميل الحالات: ${error instanceof Error ? error.message : 'خطأ غير معروف'}`
        : `Could not load cases: ${error instanceof Error ? error.message : 'Unknown error'}`;
    }
  }

  sectorSelect.onchange = () => void loadSector();
  caseSelect.onchange = renderSelectedCase;
  void loadSector();
  return container;
}
