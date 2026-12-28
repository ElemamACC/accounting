import { isSectorCasePackage, type SectorCasePackage } from '../../domain/sectorCases.js';
import type { Lang } from '../../domain/types.js';
import { formatMoney } from '../../i18n/strings.js';

const SECTOR_ACCOUNT_LABELS: Record<string, { ar: string; en: string }> = {
  'cash': { ar: 'النقدية بالصندوق', en: 'Cash' },
  'bank': { ar: 'النقدية بالمصرف', en: 'Bank' },
  'capital': { ar: 'رأس المال', en: 'Capital' },
  'opening-equity': { ar: 'رصيد حقوق الملكية الافتتاحي', en: 'Opening Equity' },
  'equipment': { ar: 'الأجهزة والمعدات', en: 'Equipment' },
  'furniture': { ar: 'الأثاث والتجهيزات', en: 'Furniture' },
  'accumulated-depreciation': { ar: 'مجمع الإهلاك', en: 'Accumulated Depreciation' },
  'depreciation-expense': { ar: 'مصروف الإهلاك', en: 'Depreciation Expense' },
  'inventory': { ar: 'المخزون', en: 'Inventory' },
  'raw-materials-inventory': { ar: 'مخزون المواد الخام', en: 'Raw Materials Inventory' },
  'work-in-process': { ar: 'إنتاج تحت التشغيل (WIP)', en: 'Work in Process' },
  'drug-inventory': { ar: 'مخزون الأدوية', en: 'Drug Inventory' },
  'receivable': { ar: 'الذمم المدينة (العملاء)', en: 'Accounts Receivable' },
  'retention-receivable': { ar: 'محتجزات الضمان المدينة', en: 'Retention Receivable' },
  'insurance-receivable': { ar: 'ذمم شركات التأمين', en: 'Insurance Receivable' },
  'guest-receivable': { ar: 'ذمم النزلاء', en: 'Guest Receivable' },
  'payables': { ar: 'الدائنون (الموردون)', en: 'Accounts Payable' },
  'accounts-payable': { ar: 'الذمم الدائنة (الموردون)', en: 'Accounts Payable' },
  'client-advance': { ar: 'عهدة المستورد (التزام)', en: 'Client Customs Advance' },
  'contract-liability': { ar: 'التزام عقد (دفعات مقدمة)', en: 'Contract Liability' },
  'contract-asset': { ar: 'أصل عقد (أعمال غير مفوترة)', en: 'Contract Asset' },
  'guest-deposit-liability': { ar: 'حجوزات نزلاء مقدمة', en: 'Guest Deposit Liability' },
  'service-fee-payable': { ar: 'رسوم خدمة مستحقة للموظفين', en: 'Service Fee Payable' },
  'tourism-fee-payable': { ar: 'رسم سياحي مستحق', en: 'Tourism Fee Payable' },
  'onerous-contract-provision': { ar: 'مخصص عقد متوقع الخسارة', en: 'Onerous Contract Provision' },
  'ecl-allowance': { ar: 'مخصص خسائر ائتمانية (ECL)', en: 'ECL Allowance' },
  'contract-revenue': { ar: 'إيرادات العقود والمبيعات', en: 'Contract Revenue' },
  'customs-fees-revenue': { ar: 'إيراد أتعاب التخليص الجمركي', en: 'Customs Clearance Fee Revenue' },
  'service-revenue': { ar: 'إيرادات الخدمات الطبية', en: 'Service Revenue' },
  'claim-denial-contra-revenue': { ar: 'مرفوضات مطالبات تأمين (مقابل إيراد)', en: 'Claim Denial Contra-Revenue' },
  'room-revenue': { ar: 'إيراد الغرف', en: 'Room Revenue' },
  'food-revenue': { ar: 'إيراد الأغذية والمشروبات', en: 'Food & Beverage Revenue' },
  'events-revenue': { ar: 'إيراد القاعات والفعاليات', en: 'Events Revenue' },
  'sales': { ar: 'إيرادات المبيعات', en: 'Sales Revenue' },
  'cost-of-goods-sold': { ar: 'تكلفة البضاعة المباعة', en: 'Cost of Goods Sold' },
  'manufacturing-overhead': { ar: 'تكاليف تشغيل محطة الخلط', en: 'Batching Plant Overhead' },
  'delivery-expense': { ar: 'مصروف التوصيل بالخلاطات', en: 'Mixer Delivery Expense' },
  'materials-expense': { ar: 'مصروف مواد الموقع', en: 'Site Materials Expense' },
  'wages-expense': { ar: 'مصروف الأجور والرواتب', en: 'Wages Expense' },
  'subcontractor-expense': { ar: 'مصروف مقاولي الباطن', en: 'Subcontractor Expense' },
  'administrative-expense': { ar: 'مصروفات إدارية وعمومية', en: 'Administrative Expense' },
  'onerous-contract-expense': { ar: 'خسارة عقد متوقع الخسارة', en: 'Onerous Contract Expense' },
  'card-clearing': { ar: 'حساب تسوية البطاقات', en: 'Card Clearing' },
  'card-fee-expense': { ar: 'عمولات نقاط البيع والبطاقات', en: 'Card Fee Expense' },
  'food-cost': { ar: 'تكلفة الغذاء المعيارية', en: 'Standard Food Cost' },
  'waste-expense': { ar: 'مصروف الهدر الغذائي', en: 'Food Waste Expense' },
  'staff-meals-expense': { ar: 'مصروف وجبات الموظفين', en: 'Staff Meals Expense' },
  'inventory-shortage-expense': { ar: 'مصروف عجز الجرد', en: 'Inventory Shortage Expense' },
  'rent-expense': { ar: 'مصروف الإيجار', en: 'Rent Expense' },
  'consumption-expense': { ar: 'مصروف الاستهلاك التشغيلي', en: 'Operating Consumption Expense' },
  'utilities-expense': { ar: 'مصروف المرافق والطاقة', en: 'Utilities Expense' },
  'ecl-expense': { ar: 'مصروف خسائر ائتمانية متوقعة', en: 'ECL Expense' },
  'expiry-expense': { ar: 'مصروف أدوية منتهية الصلاحية', en: 'Expired Medicines Expense' }
};

function formatSectorAccount(code: string, lang: Lang): string {
  const mapped = SECTOR_ACCOUNT_LABELS[code];
  if (!mapped) return code;
  return lang === 'ar' ? `${mapped.ar} (${code})` : mapped.en;
}
const SECTORS = [
  { id: 'construction', path: './content/project-construction-01.json', ar: 'المقاولات', en: 'Construction' },
  { id: 'restaurant', path: './content/project-restaurant-01.json', ar: 'المطاعم', en: 'Restaurants' },
  { id: 'hotel', path: './content/project-hotel-01.json', ar: 'الفنادق', en: 'Hotels' },
  { id: 'healthcare', path: './content/project-healthcare-01.json', ar: 'الرعاية الصحية', en: 'Healthcare' },
  { id: 'customs', path: './content/project-customs-01.json', ar: 'التخليص الجمركي', en: 'Customs clearance' },
  { id: 'concrete', path: './content/project-concrete-01.json', ar: 'الخرسانة الجاهزة', en: 'Ready-mix concrete' },
  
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
    const entries = scenario.journalEntries ?? [];
    const reveal = document.createElement('button');
    reveal.type = 'button';
    reveal.className = 'btn btn-primary';
    reveal.style.minHeight = '44px';
    reveal.textContent = entries.length
      ? ar ? 'إظهار فكرة الحل والقيود' : 'Reveal solution and entries'
      : ar ? 'إظهار التحليل' : 'Reveal analysis';

    const solution = document.createElement('div');
    solution.hidden = true;
    if (entries.length === 0) {
      const analysisOnly = document.createElement('p');
      analysisOnly.className = 'feedback-box';
      analysisOnly.textContent = ar
        ? 'تحليل دون قيد مستقل؛ لا تُكرر معاملات الحالة الأساسية.'
        : 'Analysis only; no separate entry is posted, so base-case transactions are not duplicated.';
      solution.appendChild(analysisOnly);
    }
    for (const [entryIndex, entry] of entries.entries()) {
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
        account.textContent = formatSectorAccount(line.account, lang);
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
        ? entries.length
          ? ar ? 'إظهار فكرة الحل والقيود' : 'Reveal solution and entries'
          : ar ? 'إظهار التحليل' : 'Reveal analysis'
        : ar
          ? entries.length ? 'إخفاء الحل' : 'إخفاء التحليل'
          : entries.length ? 'Hide solution' : 'Hide analysis';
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
      let raw: unknown;
      for (let attempt = 0; attempt < 2; attempt += 1) {
        const requestUrl = attempt === 0
          ? sector.path
          : `${sector.path}?refresh=${Date.now()}`;
        const response = await fetch(requestUrl, { cache: attempt === 0 ? 'default' : 'no-store' });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        try {
          raw = await response.json();
        } catch (parseError) {
          console.error('Sector case package returned invalid JSON', parseError);
          if (attempt === 1) throw new Error('Sector package JSON remained invalid after update.');
          const registration = await navigator.serviceWorker?.getRegistration();
          try {
            await registration?.update();
          } catch (updateError) {
            console.error('Service worker update failed before sector-case retry', updateError);
          }
          continue;
        }
        if (isSectorCasePackage(raw) && raw.sector === sector.id) break;
        if (attempt === 1) throw new Error('Sector package schema validation failed after update.');

        const registration = await navigator.serviceWorker?.getRegistration();
        try {
          await registration?.update();
        } catch (updateError) {
          console.error('Service worker update failed before sector-case retry', updateError);
        }
      }
      if (currentRequest !== requestId) return;

      if (!isSectorCasePackage(raw) || raw.sector !== sector.id) {
        throw new Error('Sector package schema validation failed.');
      }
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
      console.error('Unable to load sector case package', error);
      status.textContent = ar
        ? 'تعذر تحميل حالات التدريب. تحقق من الاتصال أو أعد المحاولة.'
        : 'Training cases could not be loaded. Check your connection or try again.';
    }
  }

  sectorSelect.onchange = () => void loadSector();
  caseSelect.onchange = renderSelectedCase;
  void loadSector();
  return container;
}

