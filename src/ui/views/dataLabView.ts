import { calculateAging, type AgingInvoice } from '../../domain/aging.js';
import { detectInvoiceAnomalies, type TrainingInvoice } from '../../domain/invoiceAnomalies.js';
import { analyzePareto, type ProfitCategory } from '../../domain/pareto.js';
import type { Lang } from '../../domain/types.js';
import './workspaces.css';

type Samples = {
  asOfDate: string;
  aging: AgingInvoice[];
  pareto: ProfitCategory[];
  invoiceThresholdMinor: number;
  invoices: TrainingInvoice[];
};
type Course = {
  totalHours: number;
  units: { id: string; hours: number; title: { ar: string; en: string }; topics: { ar: string[]; en: string[] } }[];
};

const COPY = {
  ar: {
    title: 'تحليل البيانات المالية للمحاسبين',
    disclaimer: 'بيانات التدريب مصطنعة. النتائج مؤشرات للفحص وليست إثباتاً لخطأ أو احتيال.',
    age: 'أعمار الديون',
    pareto: 'تحليل الربحية 80/20',
    invoices: 'الفواتير المكررة والشاذة',
    run: 'تشغيل التحليل',
    due: 'تاريخ الاستحقاق',
    amount: 'المبلغ (وحدات صغرى)',
    asOf: 'تاريخ التقرير',
    category: 'الفئة',
    revenue: 'الإيراد',
    cost: 'التكلفة',
    supplier: 'المورد',
    number: 'رقم الفاتورة',
    threshold: 'حد الفحص الذي تختاره (وحدات صغرى)',
    duplicate: 'مكررة',
    overThreshold: 'تتجاوز حد الفحص',
    overdue: ['غير مستحقة', '1–30 يوماً', '31–60 يوماً', '61–90 يوماً', 'أكثر من 90 يوماً'],
    profit: 'الربح',
    cumulative: 'المساهمة التراكمية من الربح الموجب (%)',
    noResult: 'أدخل البيانات ثم شغّل التحليل.',
    sample: 'ملف التدريب CSV',
    solution: 'نموذج الحل CSV',
    loadFailed: 'تعذر تحميل بيانات التدريب.'
  },
  en: {
    title: 'Financial data analysis for accountants',
    disclaimer: 'Synthetic training data. Results are screening indicators, not proof of error or fraud.',
    age: 'Receivables aging',
    pareto: 'Profitability 80/20',
    invoices: 'Duplicate and unusual invoices',
    run: 'Run analysis',
    due: 'Due date',
    amount: 'Amount (minor units)',
    asOf: 'As-of date',
    category: 'Category',
    revenue: 'Revenue',
    cost: 'Cost',
    supplier: 'Supplier',
    number: 'Invoice number',
    threshold: 'Your screening threshold (minor units)',
    duplicate: 'Duplicate',
    overThreshold: 'Above threshold',
    overdue: ['Not due', '1–30 days', '31–60 days', '61–90 days', 'Over 90 days'],
    profit: 'Profit',
    cumulative: 'Cumulative share of positive profit (%)',
    noResult: 'Enter data and run the analysis.',
    sample: 'Training CSV',
    solution: 'Solution model CSV',
    loadFailed: 'Training data could not be loaded.'
  }
} as const;

export async function renderDataLabView(lang: Lang, onBack: () => void): Promise<HTMLElement> {
  const ar = lang === 'ar';
  const copy = COPY[lang];
  const root = document.createElement('main');
  root.className = 'card';
  const heading = document.createElement('h2');
  heading.textContent = copy.title;
  const back = document.createElement('button');
  back.type = 'button';
  back.className = 'btn';
  back.textContent = ar ? 'العودة للمكتبة' : 'Back to library';
  back.onclick = onBack;
  const note = document.createElement('p');
  note.textContent = copy.disclaimer;
  const host = document.createElement('section');
  root.append(heading, back, note);
  try {
    const [response, courseResponse] = await Promise.all([
      fetch('./data/data-lab-samples.json'),
      fetch('./library/data-analysis.json')
    ]);
    if (!response.ok || !courseResponse.ok) throw new Error('Sample data unavailable.');
    const samples = await response.json() as Samples;
    const course = await courseResponse.json() as Course;
    renderCourse(root, course);
    root.appendChild(host);
    renderTabs(host, samples, lang);
  } catch {
    const error = document.createElement('p');
    error.setAttribute('role', 'alert');
    error.textContent = copy.loadFailed;
    host.appendChild(error);
    root.appendChild(host);
  }
  return root;

  function renderCourse(target: HTMLElement, course: Course): void {
    const section = document.createElement('section');
    section.className = 'bento-cards';
    const overview = document.createElement('p');
    overview.textContent = ar
      ? `منهج تدريبي من 4 وحدات بإجمالي ${course.totalHours} ساعة.`
      : `A four-unit learning path totaling ${course.totalHours} hours.`;
    section.appendChild(overview);
    for (const unit of course.units) {
      const details = document.createElement('details');
      details.className = 'career-card';
      const summary = document.createElement('summary');
      summary.textContent = `${unit.title[lang]} — ${unit.hours} ${ar ? 'ساعات' : 'hours'}`;
      const list = document.createElement('ul');
      for (const topic of unit.topics[lang]) {
        const item = document.createElement('li');
        item.textContent = topic;
        list.appendChild(item);
      }
      details.append(summary, list);
      section.appendChild(details);
    }
    target.appendChild(section);
  }

  function renderTabs(target: HTMLElement, samples: Samples, selectedLang: Lang): void {
    const tabs = document.createElement('nav');
    tabs.className = 'data-lab-tabs';
    const panel = document.createElement('div');
    const options = [
      { id: 'aging', label: copy.age },
      { id: 'pareto', label: copy.pareto },
      { id: 'invoices', label: copy.invoices }
    ] as const;
    for (const option of options) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'btn';
      button.textContent = option.label;
      button.onclick = () => {
        for (const item of Array.from(tabs.querySelectorAll('button'))) {
          item.classList.toggle('btn-primary', item === button);
        }
        panel.replaceChildren();
        if (option.id === 'aging') drawAging(panel, samples);
        else if (option.id === 'pareto') drawPareto(panel, samples);
        else drawInvoices(panel, samples);
      };
      if (option.id === 'aging') button.classList.add('btn-primary');
      tabs.appendChild(button);
    }
    target.append(tabs, panel);
    drawAging(panel, samples);
  }

  function drawAging(panel: HTMLElement, samples: Samples): void {
    const rows = samples.aging.map((item) => ({ ...item }));
    const asOf = textField(copy.asOf, samples.asOfDate, 'date');
    const table = createTable([copy.due, copy.amount]);
    rows.forEach((row) => {
      const due = textField(copy.due, row.dueDate, 'date');
      const amount = numberField(copy.amount, row.outstandingAmountMinor);
      table.append(rowCells([due, amount]));
      due.oninput = () => { row.dueDate = due.value; };
      amount.oninput = () => { row.outstandingAmountMinor = Number(amount.value); };
    });
    const result = resultHost();
    const run = button(copy.run, () => {
      try {
        result.replaceChildren();
        for (const bucket of calculateAging(rows, asOf.value)) {
          result.append(resultRow(copy.overdue[['current', 'days1To30', 'days31To60', 'days61To90', 'over90'].indexOf(bucket.id)] ?? bucket.id, bucket.count, bucket.amountMinor));
        }
      } catch {
        result.textContent = ar ? 'راجع التواريخ والمبالغ المدخلة.' : 'Check the entered dates and amounts.';
      }
    });
    panel.append(asOf, table, run, sampleLinks('aging'), result);
  }

  function drawPareto(panel: HTMLElement, samples: Samples): void {
    const rows = samples.pareto.map((item) => ({ ...item }));
    const table = createTable([copy.category, copy.revenue, copy.cost]);
    rows.forEach((row) => {
      const category = textField(copy.category, row.id);
      const revenue = numberField(copy.revenue, row.revenueMinor);
      const cost = numberField(copy.cost, row.costMinor);
      table.append(rowCells([category, revenue, cost]));
      category.oninput = () => { row.id = category.value; };
      revenue.oninput = () => { row.revenueMinor = Number(revenue.value); };
      cost.oninput = () => { row.costMinor = Number(cost.value); };
    });
    const result = resultHost();
    const run = button(copy.run, () => {
      try {
        result.replaceChildren();
        for (const item of analyzePareto(rows)) {
          result.append(resultRow(item.id, item.profitMinor, item.cumulativePositiveProfitPercent));
        }
      } catch {
        result.textContent = ar ? 'أدخل الإيراد والتكلفة بوحدات صغرى صحيحة.' : 'Enter revenue and cost as integer minor units.';
      }
    });
    panel.append(table, run, sampleLinks('pareto'), result);
  }

  function drawInvoices(panel: HTMLElement, samples: Samples): void {
    const rows = samples.invoices.map((item) => ({ ...item }));
    const threshold = numberField(copy.threshold, samples.invoiceThresholdMinor);
    const table = createTable([copy.supplier, copy.number, copy.amount]);
    rows.forEach((row) => {
      const supplier = textField(copy.supplier, row.supplier);
      const invoiceNo = textField(copy.number, row.invoiceNumber);
      const amount = numberField(copy.amount, row.amountMinor);
      table.append(rowCells([supplier, invoiceNo, amount]));
      supplier.oninput = () => { row.supplier = supplier.value; };
      invoiceNo.oninput = () => { row.invoiceNumber = invoiceNo.value; };
      amount.oninput = () => { row.amountMinor = Number(amount.value); };
    });
    const result = resultHost();
    const run = button(copy.run, () => {
      try {
        result.replaceChildren();
        for (const item of detectInvoiceAnomalies(rows, Number(threshold.value))) {
          const flags = [
            item.duplicateOf ? `${copy.duplicate}: ${item.duplicateOf}` : '',
            item.exceedsUserThreshold ? copy.overThreshold : ''
          ].filter(Boolean).join(' • ');
          result.append(resultRow(item.id, flags || (ar ? 'لا توجد إشارة' : 'No flag')));
        }
      } catch {
        result.textContent = ar ? 'راجع أرقام الفواتير والمبالغ وحد الفحص.' : 'Check invoice IDs, amounts, and screening threshold.';
      }
    });
    panel.append(threshold, table, run, sampleLinks('invoices'), result);
  }

  function createTable(headers: string[]): HTMLTableElement {
    const table = document.createElement('table');
    table.className = 'journal-table data-lab-table';
    const head = document.createElement('thead');
    const row = document.createElement('tr');
    for (const value of headers) {
      const th = document.createElement('th');
      th.textContent = value;
      row.appendChild(th);
    }
    head.appendChild(row);
    table.appendChild(head);
    return table;
  }

  function rowCells(fields: HTMLInputElement[]): HTMLTableRowElement {
    const row = document.createElement('tr');
    for (const input of fields) {
      const cell = document.createElement('td');
      cell.appendChild(input);
      row.appendChild(cell);
    }
    return row;
  }

  function textField(label: string, value: string, type: 'text' | 'date' = 'text'): HTMLInputElement {
    const input = document.createElement('input');
    input.type = type;
    input.value = value;
    input.setAttribute('aria-label', label);
    return input;
  }

  function numberField(label: string, value: number): HTMLInputElement {
    const input = document.createElement('input');
    input.type = 'number';
    input.min = '0';
    input.step = '1';
    input.value = String(value);
    input.setAttribute('aria-label', label);
    return input;
  }

  function button(label: string, action: () => void): HTMLButtonElement {
    const element = document.createElement('button');
    element.type = 'button';
    element.className = 'btn btn-primary';
    element.textContent = label;
    element.onclick = action;
    return element;
  }

  function resultHost(): HTMLElement {
    const output = document.createElement('div');
    output.className = 'data-lab-results';
    output.setAttribute('aria-live', 'polite');
    return output;
  }

  function resultRow(...values: (string | number)[]): HTMLElement {
    const row = document.createElement('p');
    row.textContent = values.join(' — ');
    return row;
  }

  function sampleLinks(name: 'aging' | 'pareto' | 'invoices'): HTMLElement {
    const links = document.createElement('div');
    links.className = 'data-lab-downloads';
    for (const kind of ['training', 'solution'] as const) {
      const link = document.createElement('a');
      link.className = 'btn';
      link.href = `./data/${name}-${kind}.csv`;
      link.download = `${name}-${kind}.csv`;
      link.textContent = kind === 'training' ? copy.sample : copy.solution;
      links.appendChild(link);
    }
    return links;
  }
}
