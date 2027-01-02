import { CountryProfiles } from '../domain/countryProfiles.js';
import {parseMinor} from '../domain/money.js';
import { safeHtml } from './safeHtml.js';
import { createSquircleIcon, UI_ICONS, type BadgeTone } from './components/iconBadges.js';
import type { Lang } from '../domain/types.js';
import { formatMoney } from '../i18n/strings.js';
import { isBalanced } from '../domain/engine.js';
import {
  ERP_FLOW_EXAMPLES,
  ERP_REGIONAL_VAT_NOTE,
  ERP_SYSTEM_SOURCES,
  ERP_TERMINOLOGY_MATRIX,
  VAT_RATE_RULES,
  ZAKAT_DISCLAIMER_NOTE,
  ZAKAT_SOURCE_META,
  calculateNetVatPayable,
  calculateVat,
  calculateZakat,
  type ErpFlowId,
  type VatRateRule
} from '../domain/erpTaxZakat.js';

export function renderErpTaxZakatView(lang: Lang, onBack: () => void): HTMLElement {
  let profile=CountryProfiles[0]!;
  let currency=profile.currency,decimals=profile.decimals,calendar=profile.calendar,manualRate=profile.vatRate;
  const profileControls=document.createElement('section');profileControls.className='card';
  const profileLabel=document.createElement('label');profileLabel.textContent=lang==='ar'?'بيئة تدريبية للدولة (قابلة للتعديل؛ ليست إقراراً ضريبياً)':'Training country profile (editable; not a tax filing)';
  const country=document.createElement('select');country.setAttribute('aria-label',profileLabel.textContent);
  CountryProfiles.forEach(p=>{const o=document.createElement('option');o.value=p.id;o.textContent=p.name[lang];country.append(o);});
  const curr=document.createElement('input');curr.value=currency;curr.maxLength=3;curr.setAttribute('aria-label',lang==='ar'?'رمز العملة':'Currency code');
  const places=document.createElement('input');places.type='number';places.min='0';places.max='6';places.value=String(decimals);places.setAttribute('aria-label',lang==='ar'?'المنازل العشرية':'Decimal places');
  const cal=document.createElement('select');cal.setAttribute('aria-label',lang==='ar'?'الحول':'Calendar');for(const c of ['hijri','gregorian'] as const){const o=document.createElement('option');o.value=c;o.textContent=c==='hijri'?'هجري / Hijri (2.5%)':'ميلادي / Gregorian (2.577%)';cal.append(o);}
  cal.value=calendar;
  const rate=document.createElement('input');rate.type='number';rate.min='0';rate.max='100';rate.step='.001';rate.value=String(manualRate);rate.setAttribute('aria-label','VAT %');
  const change=()=>{if(/^[A-Z]{3}$/.test(curr.value.toUpperCase()))currency=curr.value.toUpperCase();const d=Number(places.value);if(Number.isInteger(d)&&d>=0&&d<=6)decimals=d;calendar=cal.value==='gregorian'?'gregorian':'hijri';const rt=Number(rate.value);if(Number.isFinite(rt)&&rt>=0&&rt<=100)manualRate=rt;profileControls.dispatchEvent(new Event('profilechange'));};
  country.onchange=()=>{profile=CountryProfiles.find(p=>p.id===country.value)??CountryProfiles[0]!;curr.value=profile.currency;places.value=String(profile.decimals);cal.value=profile.calendar;rate.value=String(profile.vatRate);change();};
  for(const input of [curr,places,cal,rate])input.onchange=change;
  profileControls.append(profileLabel,country,curr,places,cal,rate);

  const container = document.createElement('div');
  container.className = 'container';

  let activeTab: 'flows' | 'compare' | 'vat' | 'zakat' = 'flows';
  let selectedFlowId: ErpFlowId = 'sales_invoice';

  let selectedVatRuleId: VatRateRule['id'] = 'sa_15';
  let vatMode: 'exclusive' | 'inclusive' = 'exclusive';
  let vatAmountMajor = '1000';
  let outputVatMajor = '1500';
  let inputVatMajor = '900';

  let zakatAssetsMajor = '120000';
  let zakatLiabMajor = '20000';
  let zakatNisabMajor = '15000';

  const topCard = document.createElement('div');
  topCard.className = 'card';
  topCard.style.display = 'flex';
  topCard.style.justifyContent = 'space-between';
  topCard.style.alignItems = 'center';
  topCard.style.flexWrap = 'wrap';
  topCard.style.gap = '0.75rem';

  const titleWrap = document.createElement('div');
  titleWrap.innerHTML = safeHtml(`
    <h2 style="margin:0;">${lang === 'ar' ? 'منطق ERP السحابي وضريبة القيمة المضافة والزكاة' : 'Cloud ERP Logic, VAT & Zakat'}</h2>
    <p style="margin:0.25rem 0 0; color:var(--muted); font-size:0.88rem;">
      ${
        lang === 'ar'
          ? 'الأثر المحاسبي الخلفي للعمليات • مقارنة الأنظمة • تمارين VAT والزكاة موثقة المصادر'
          : 'Back-end journal impact • ERP terminology matrix • Source-verified VAT & Zakat exercises'
      }
    </p>
  `);

  const backBtn = document.createElement('button');
  backBtn.className = 'btn';
  backBtn.style.minHeight = '44px';
  backBtn.textContent = lang === 'ar' ? '← العودة للرئيسية' : '← Back to Home';
  backBtn.onclick = onBack;

  topCard.append(titleWrap, backBtn);
  container.appendChild(topCard);

  const toolsGrid = document.createElement('div');
  toolsGrid.className = 'grid-2';
  toolsGrid.style.marginBottom = '1rem';
  const subTools: { hash: string; ar: string; en: string; icon: string; tone: BadgeTone }[] = [
    { hash: '#managerial', ar: 'المحاسبة الإدارية والتعادل', en: 'Managerial & Break-Even', icon: UI_ICONS.calc, tone: 'teal' },
    { hash: '#analysis', ar: 'النسب والتحليل المالي', en: 'Financial Ratios & Analysis', icon: UI_ICONS.sparkle, tone: 'sky' },
    { hash: '#feasibility', ar: 'مختبر دراسات الجدوى', en: 'Feasibility Study Lab', icon: UI_ICONS.customs, tone: 'violet' },
    { hash: '#assets', ar: 'سجل الأصول وIAS 36', en: 'Fixed Assets & IAS 36', icon: UI_ICONS.service, tone: 'amber' },
    { hash: '#toolbox', ar: 'IFRS 16 والتقييم الاستثماري', en: 'IFRS 16 & NPV/IRR', icon: UI_ICONS.commercial, tone: 'indigo' },
    { hash: '#treasury', ar: 'الخزينة والتنبؤ والإقفال', en: 'Treasury & Close Checklist', icon: UI_ICONS.summaries, tone: 'emerald' },
    { hash: '#trade', ar: 'الاعتمادات والرواتب وIAS 21', en: 'LC, Payroll & IAS 21', icon: UI_ICONS.customs, tone: 'sky' },
    { hash: '#audit', ar: 'تحدي التدقيق والرقابة', en: 'Audit & Controls Challenge', icon: UI_ICONS.healthcare, tone: 'rose' },
    { hash: '#archive', ar: 'مختبر الأرشفة وقوالب Excel', en: 'Archive Lab & Excel Templates', icon: UI_ICONS.manufacturing, tone: 'slate' }
  ];
  for (const tool of subTools) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn';
    btn.style.minHeight = '44px';
    btn.classList.add("tool-tile-btn");btn.append(createSquircleIcon(tool.icon,tool.tone,32),document.createTextNode(lang==="ar"?tool.ar:tool.en));
    btn.onclick = () => { window.location.hash = tool.hash; };
    toolsGrid.appendChild(btn);
  }
  container.appendChild(toolsGrid);

  const navBar = document.createElement('div');
  navBar.style.display = 'flex';
  navBar.style.flexWrap = 'wrap';
  navBar.style.gap = '0.5rem';
  navBar.style.marginBottom = '1rem';

  const host = document.createElement('div');

  function renderSub(): void {
    navBar.replaceChildren();
    const tabs: { id: typeof activeTab; label: { ar: string; en: string } }[] = [
      { id: 'flows', label: { ar: '1. مسارات ERP والقيود الخلفية (6)', en: '1. ERP Flows & Entries (6)' } },
      { id: 'compare', label: { ar: '2. مقارنة الأنظمة الستة', en: '2. 6-ERP Comparison' } },
      { id: 'vat', label: { ar: '3. ضريبة القيمة المضافة (VAT)', en: '3. Value Added Tax (VAT)' } },
      { id: 'zakat', label: { ar: '4. الزكاة المحاسبية (2.5%)', en: '4. Accounting Zakat (2.5%)' } }
    ];

    for (const tb of tabs) {
      const btn = document.createElement('button');
      btn.className = `btn ${activeTab === tb.id ? 'btn-primary' : ''}`;
      btn.style.minHeight = '44px';
      btn.classList.add("icon-pill-btn");btn.append(createSquircleIcon(tb.id==="flows"?UI_ICONS.sparkle:tb.id==="compare"?UI_ICONS.table:tb.id==="vat"?UI_ICONS.calc:UI_ICONS.scale,tb.id==="flows"?"teal":tb.id==="compare"?"indigo":tb.id==="vat"?"sky":"emerald",24),document.createTextNode(tb.label[lang]));
      btn.onclick = () => {
        activeTab = tb.id;
        renderSub();
      };
      navBar.appendChild(btn);
    }

    host.replaceChildren();

    if (activeTab === 'flows') {
      const card = document.createElement('div');
      card.className = 'card';

      const selectorRow = document.createElement('div');
      selectorRow.style.display = 'flex';
      selectorRow.style.flexWrap = 'wrap';
      selectorRow.style.gap = '0.45rem';
      selectorRow.style.marginBottom = '1rem';

      for (const fl of ERP_FLOW_EXAMPLES) {
        const fBtn = document.createElement('button');
        fBtn.className = `btn ${fl.id === selectedFlowId ? 'btn-primary' : ''}`;
        fBtn.style.minHeight = '44px';
        fBtn.style.fontSize = '0.84rem';
        fBtn.textContent = fl.title[lang];
        fBtn.onclick = () => {
          selectedFlowId = fl.id;
          renderSub();
        };
        selectorRow.appendChild(fBtn);
      }
      card.appendChild(selectorRow);

      const current =
        ERP_FLOW_EXAMPLES.find((f) => f.id === selectedFlowId) ?? ERP_FLOW_EXAMPLES[0]!;
      const balanced = isBalanced(current.journalLines);

      let totalDebit = 0;
      let totalCredit = 0;
      for (const l of current.journalLines) {
        if (l.side === 'debit') totalDebit += l.amount;
        else totalCredit += l.amount;
      }

      const detailBox = document.createElement('div');
      detailBox.innerHTML = safeHtml(`
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem;">
          <h3 style="margin:0; color:var(--primary);">${current.title[lang]}</h3>
          <span class="badge ${balanced ? 'badge-success' : 'badge-danger'}">
            ${balanced ? (lang === 'ar' ? 'قيد خلفي متوازن 100% ✓' : 'Balanced Back-end Entry 100% ✓') : 'Unbalanced'}
          </span>
        </div>
        <div class="doc-box">
          <strong>${lang === 'ar' ? 'الإجراء في شاشة النظام:' : 'User Action in ERP:'}</strong> ${current.triggerAction[lang]}
        </div>
        <p style="font-size:0.92rem;">${current.explanation[lang]}</p>
        <table class="journal-table">
          <thead>
            <tr>
              <th>${lang === 'ar' ? 'رمز الحساب' : 'Code'}</th>
              <th>${lang === 'ar' ? 'اسم الحساب' : 'Account'}</th>
              <th>${lang === 'ar' ? 'مدين (Debit)' : 'Debit'}</th>
              <th>${lang === 'ar' ? 'دائن (Credit)' : 'Credit'}</th>
            </tr>
          </thead>
          <tbody>
            ${current.journalLines
              .map(
                (line) => `
              <tr>
                <td><strong>${line.account}</strong></td>
                <td>${current.accountLabels[line.account]?.[lang] ?? line.account}</td>
                <td>${line.side === 'debit' ? formatMoney(line.amount, current.minorUnit, current.currencyCode, lang) : '—'}</td>
                <td>${line.side === 'credit' ? formatMoney(line.amount, current.minorUnit, current.currencyCode, lang) : '—'}</td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
        <div class="totals-bar">
          <span>${lang === 'ar' ? 'إجمالي المدين:' : 'Total Debit:'} ${formatMoney(totalDebit, current.minorUnit, current.currencyCode, lang)}</span>
          <span>${lang === 'ar' ? 'إجمالي الدائن:' : 'Total Credit:'} ${formatMoney(totalCredit, current.minorUnit, current.currencyCode, lang)}</span>
        </div>
      `);

      card.appendChild(detailBox);
      host.appendChild(card);
    } else if (activeTab === 'compare') {
      const card = document.createElement('div');
      card.className = 'card';
      card.innerHTML = safeHtml(`
        <h3 style="margin-top:0;">${lang === 'ar' ? 'مقارنة المصطلحات المحاسبية عبر الأنظمة السحابية الستة' : 'Accounting Terminology Comparison Across 6 Cloud ERPs'}</h3>
        <p style="font-size:0.88rem; color:var(--muted);">
          ${
            lang === 'ar'
              ? 'واجهة تعليمية عامة تقارن المسميات الوظيفية دون نسخ واجهات أو شعارات تجارية.'
              : 'Neutral educational comparison of functional terms without copying proprietary UIs or logos.'
          }
        </p>
        <div style="overflow-x:auto;">
          <table class="journal-table">
            <thead>
              <tr>
                <th>${lang === 'ar' ? 'العملية / المفهوم' : 'Concept'}</th>
                <th>Odoo</th>
                <th>QuickBooks</th>
                <th>Zoho Books</th>
                <th>Xero</th>
                <th>قيود (Qoyod)</th>
                <th>دفترة (Daftra)</th>
              </tr>
            </thead>
            <tbody>
              ${ERP_TERMINOLOGY_MATRIX.map(
                (row) => `
                <tr>
                  <td><strong>${row.concept[lang]}</strong></td>
                  <td dir="ltr">${row.odoo}</td>
                  <td dir="ltr">${row.quickbooks}</td>
                  <td dir="ltr">${row.zohoBooks}</td>
                  <td dir="ltr">${row.xero}</td>
                  <td>${row.qoyod}</td>
                  <td>${row.daftra}</td>
                </tr>
              `
              ).join('')}
            </tbody>
          </table>
        </div>
        <h4 style="margin-bottom:0.5rem;">${lang === 'ar' ? 'المصادر الرسمية وتاريخ التحقق:' : 'Official Sources & Verification Dates:'}</h4>
        <ul style="margin:0; padding-inline-start:1.25rem; font-size:0.85rem; color:var(--muted);">
          ${ERP_SYSTEM_SOURCES.map(
            (s) =>
              `<li><strong>${s.systemName}:</strong> ${s.sourceTitle[lang]} (${lang === 'ar' ? 'تاريخ التحقق:' : 'Verified:'} ${s.verifiedAt})</li>`
          ).join('')}
        </ul>
      `);
      host.appendChild(card);
    } else if (activeTab === 'vat') {
      const card = document.createElement('div');
      card.className = 'card';

      const noteBox = document.createElement('div');
      noteBox.className = 'feedback-box';
      noteBox.style.marginTop = '0';
      noteBox.style.marginBottom = '1rem';
      noteBox.innerHTML = safeHtml(`<strong>${ERP_REGIONAL_VAT_NOTE[lang]}</strong>`);
      card.appendChild(noteBox);

      const rule = VAT_RATE_RULES.find((r) => r.id === selectedVatRuleId) ?? VAT_RATE_RULES[0]!;

      const controls = document.createElement('div');
      controls.className = 'grid-2';
      controls.style.marginBottom = '1rem';

      const countryWrap = document.createElement('div');
      countryWrap.innerHTML = safeHtml(`<label style="display:block; font-weight:600; margin-bottom:0.3rem;">${lang === 'ar' ? '1. اختر الدولة / النسبة الموثقة:' : '1. Select Country / Verified Rate:'}</label>`);
      const countrySelect = document.createElement('select');
      countrySelect.style.minHeight = '44px';
      for (const r of VAT_RATE_RULES) {
        const opt = document.createElement('option');
        opt.value = r.id;
        opt.textContent = `${r.country[lang]} (${r.ratePercent}%)`;
        if (r.id === selectedVatRuleId) opt.selected = true;
        countrySelect.appendChild(opt);
      }
      countrySelect.onchange = () => {
        manualRate=VAT_RATE_RULES.find(r=>r.id===countrySelect.value)?.ratePercent??manualRate;rate.value=String(manualRate);
        selectedVatRuleId = countrySelect.value as VatRateRule['id'];
        renderSub();
      };
      countryWrap.appendChild(countrySelect);

      const modeWrap = document.createElement('div');
      modeWrap.innerHTML = safeHtml(`<label style="display:block; font-weight:600; margin-bottom:0.3rem;">${lang === 'ar' ? '2. نوع السعر المدخل:' : '2. Price Basis:'}</label>`);
      const modeSelect = document.createElement('select');
      modeSelect.style.minHeight = '44px';
      modeSelect.innerHTML = safeHtml(`
        <option value="exclusive" ${vatMode === 'exclusive' ? 'selected' : ''}>${lang === 'ar' ? 'غير شامل الضريبة (Tax Exclusive)' : 'Tax Exclusive (Net)'}</option>
        <option value="inclusive" ${vatMode === 'inclusive' ? 'selected' : ''}>${lang === 'ar' ? 'شامل الضريبة (Tax Inclusive)' : 'Tax Inclusive (Gross)'}</option>
      `);
      modeSelect.onchange = () => {
        vatMode = modeSelect.value as 'exclusive' | 'inclusive';
        renderSub();
      };
      modeWrap.appendChild(modeSelect);

      controls.append(countryWrap, modeWrap);
      card.appendChild(controls);

      const metaBox = document.createElement('div');
      metaBox.className = 'doc-box';
      metaBox.innerHTML = safeHtml(`
        <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:0.5rem;">
          <strong>${rule.country[lang]} — ${rule.ratePercent}%</strong>
          <span class="badge ${rule.isHypotheticalTraining ? 'badge-info' : 'badge-success'}">
            ${
              rule.isHypotheticalTraining
                ? lang === 'ar'
                  ? 'افتراضية للتدريب'
                  : 'Hypothetical for Training'
                : lang === 'ar'
                  ? 'نسبة موثقة'
                  : 'Verified Rate'
            }
          </span>
        </div>
        <p style="margin:0.4rem 0 0; font-size:0.85rem; color:var(--muted);">
          📚 ${lang === 'ar' ? 'المصدر:' : 'Source:'} ${rule.source[lang]}<br/>
          📅 ${lang === 'ar' ? 'تاريخ السريان:' : 'Effective Date:'} ${rule.effectiveDate} • ${lang === 'ar' ? 'تاريخ التحقق:' : 'Verified:'} ${rule.verifiedAt}
        </p>
      `);
      card.appendChild(metaBox);

      const amtWrap = document.createElement('div');
      amtWrap.style.marginBottom = '1rem';
      amtWrap.innerHTML = safeHtml(`<label style="display:block; font-weight:600; margin-bottom:0.3rem;">${lang === 'ar' ? '3. المبلغ الأساسي (بالوحدة الرئيسية):' : '3. Base Amount (Major Units):'}</label>`);
      const amtInput = document.createElement('input');
      amtInput.type = 'text';
      amtInput.inputMode = 'decimal';
      amtInput.min = '0';
      amtInput.style.minHeight = '44px';
      amtInput.value = vatAmountMajor;
      amtInput.oninput = () => {
        vatAmountMajor = amtInput.value;
        renderVatOutput();
      };
      amtWrap.appendChild(amtInput);
      card.appendChild(amtWrap);

      const vatOutDiv = document.createElement('div');
      card.appendChild(vatOutDiv);

      function renderVatOutput(): void {
        const minor = parseMinor(vatAmountMajor,decimals);
        if(minor===null){vatOutDiv.textContent=lang==='ar'?'أدخل مبلغاً صالحاً':'Enter a valid amount';return;}
        const calc = calculateVat(minor, manualRate, vatMode);
        vatOutDiv.innerHTML = safeHtml(`
          <div class="totals-bar">
            <span>${lang === 'ar' ? 'صافي المبلغ قبل الضريبة:' : 'Net Amount:'} ${formatMoney(calc.netAmountMinor, decimals, currency, lang)}</span>
            <span>${lang === 'ar' ? 'قيمة الضريبة (VAT):' : 'VAT Amount:'} ${formatMoney(calc.vatAmountMinor, decimals, currency, lang)}</span>
            <span>${lang === 'ar' ? 'الإجمالي شامل الضريبة:' : 'Gross Total:'} ${formatMoney(calc.grossAmountMinor, decimals, currency, lang)}</span>
          </div>
        `);
      }
      profileControls.onchange=()=>renderVatOutput();
      profileControls.addEventListener('profilechange',()=>{if(vatOutDiv.isConnected)renderVatOutput();});
      renderVatOutput();

      const netVatCard = document.createElement('div');
      netVatCard.style.marginTop = '1.25rem';
      netVatCard.style.paddingTop = '1rem';
      netVatCard.style.borderTop = '1px solid var(--border)';
      netVatCard.innerHTML = safeHtml(`<h4 style="margin-top:0;">${lang === 'ar' ? '4. تسوية الإقرار الضريبي (ضريبة المخرجات − ضريبة المدخلات):' : '4. Net VAT Return (Output VAT − Input VAT):'}</h4>`);

      const ioGrid = document.createElement('div');
      ioGrid.className = 'grid-2';
      ioGrid.style.marginBottom = '0.75rem';

      const outField = document.createElement('div');
      outField.innerHTML = safeHtml(`<label style="display:block; font-weight:600; margin-bottom:0.3rem;">${lang === 'ar' ? 'ضريبة المخرجات (على المبيعات):' : 'Output VAT (Sales):'}</label>`);
      const outInp = document.createElement('input');
      outInp.type = 'number';
      outInp.inputMode = 'decimal';
      outInp.style.minHeight = '44px';
      outInp.value = outputVatMajor;
      outField.appendChild(outInp);

      const inField = document.createElement('div');
      inField.innerHTML = safeHtml(`<label style="display:block; font-weight:600; margin-bottom:0.3rem;">${lang === 'ar' ? 'ضريبة المدخلات (على المشتريات القابلة للخصم):' : 'Input VAT (Deductible Purchases):'}</label>`);
      const inInp = document.createElement('input');
      inInp.type = 'number';
      inInp.inputMode = 'decimal';
      inInp.style.minHeight = '44px';
      inInp.value = inputVatMajor;
      inField.appendChild(inInp);

      ioGrid.append(outField, inField);
      netVatCard.appendChild(ioGrid);

      const netResBox = document.createElement('div');
      netVatCard.appendChild(netResBox);

      function renderNetVat(): void {
        const oVal = Math.round((parseFloat(outputVatMajor) || 0) * 1000);
        const iVal = Math.round((parseFloat(inputVatMajor) || 0) * 1000);
        const net = calculateNetVatPayable(oVal, iVal);
        const absVal = Math.abs(net.netPayableMinor);
        netResBox.innerHTML = safeHtml(`
          <div class="totals-bar">
            <span>${
              net.isRefundOrCredit
                ? lang === 'ar'
                  ? 'صافي رصيد دائن (قابل للاسترداد/الترحيل):'
                  : 'Net VAT Credit / Refundable:'
                : lang === 'ar'
                  ? 'صافي الضريبة واجبة السداد للهيئة:'
                  : 'Net VAT Payable:'
            }</span>
            <strong>${formatMoney(absVal, 3, 'UNIT', lang)}</strong>
          </div>
        `);
      }

      outInp.oninput = () => {
        outputVatMajor = outInp.value;
        renderNetVat();
      };
      inInp.oninput = () => {
        inputVatMajor = inInp.value;
        renderNetVat();
      };
      renderNetVat();

      card.appendChild(netVatCard);
      host.appendChild(card);
    } else if (activeTab === 'zakat') {
      const card = document.createElement('div');
      card.className = 'card';

      const warnBox = document.createElement('div');
      warnBox.className = 'feedback-box error';
      warnBox.style.marginTop = '0';
      warnBox.style.marginBottom = '1rem';
      warnBox.innerHTML = safeHtml(`
        <strong>⚠️ ${ZAKAT_DISCLAIMER_NOTE[lang]}</strong>
        <p style="margin:0.4rem 0 0; font-size:0.85rem;">
          📚 ${lang === 'ar' ? 'المرجع المحاسبي:' : 'Accounting Reference:'} ${ZAKAT_SOURCE_META.source[lang]} (${lang === 'ar' ? 'تاريخ التحقق:' : 'Verified:'} ${ZAKAT_SOURCE_META.verifiedAt})
        </p>
      `);
      card.appendChild(warnBox);

      const grid = document.createElement('div');
      grid.className = 'grid-2';
      grid.style.marginBottom = '1rem';

      const f1 = document.createElement('div');
      f1.innerHTML = safeHtml(`<label style="display:block; font-weight:600; margin-bottom:0.3rem;">${lang === 'ar' ? 'الأصول الزكوية (نقدية + ذمم جيدة + مخزون بغرض البيع):' : 'Zakatable Assets (Cash + Good AR + Inventory):'}</label>`);
      const i1 = document.createElement('input');
      i1.type = 'text';
      i1.inputMode = 'decimal';
      i1.style.minHeight = '44px';
      i1.value = zakatAssetsMajor;
      f1.appendChild(i1);

      const f2 = document.createElement('div');
      f2.innerHTML = safeHtml(`<label style="display:block; font-weight:600; margin-bottom:0.3rem;">${lang === 'ar' ? 'الالتزامات المتداولة الحالة الواجبة الخصم:' : 'Deductible Current Liabilities:'}</label>`);
      const i2 = document.createElement('input');
      i2.type = 'text';
      i2.inputMode = 'decimal';
      i2.style.minHeight = '44px';
      i2.value = zakatLiabMajor;
      f2.appendChild(i2);

      const f3 = document.createElement('div');
      f3.innerHTML = safeHtml(`<label style="display:block; font-weight:600; margin-bottom:0.3rem;">${lang === 'ar' ? 'قيمة النصاب التقديرية بالعملة المحلية (للتدريب):' : 'Estimated Nisab Threshold (Training):'}</label>`);
      const i3 = document.createElement('input');
      i3.type = 'text';
      i3.inputMode = 'decimal';
      i3.style.minHeight = '44px';
      i3.value = zakatNisabMajor;
      f3.appendChild(i3);

      grid.append(f1, f2, f3);
      card.appendChild(grid);

      const zResultBox = document.createElement('div');
      card.appendChild(zResultBox);

      function renderZakatOutput(): void {
        const aMinor=parseMinor(zakatAssetsMajor,decimals),lMinor=parseMinor(zakatLiabMajor,decimals),nMinor=parseMinor(zakatNisabMajor,decimals);
        if(aMinor===null||lMinor===null||nMinor===null){zResultBox.textContent=lang==='ar'?'تحقق من المبالغ':'Check the amounts';return;}
        const res=calculateZakat(aMinor,lMinor,nMinor,calendar);

        zResultBox.innerHTML = safeHtml(`
          <div class="totals-bar">
            <span>${lang === 'ar' ? 'صافي الوعاء الزكوي:' : 'Net Zakat Base:'} ${formatMoney(res.zakatBaseMinor, decimals, currency, lang)}</span>
            <span class="badge ${res.meetsNisab ? 'badge-success' : 'badge-info'}">
              ${
                res.meetsNisab
                  ? lang === 'ar'
                    ? 'بلغ النصاب'
                    : 'Meets Nisab'
                  : lang === 'ar'
                    ? 'دون النصاب (لا زكاة)'
                    : 'Below Nisab (0 Zakat)'
              }
            </span>
            <strong>${lang === 'ar' ? 'مقدار الزكاة:' : 'Zakat Due:'} ${formatMoney(res.zakatDueMinor, decimals, currency, lang)}</strong>
          </div>
        `);
      }

      i1.oninput = () => {
        zakatAssetsMajor = i1.value;
        renderZakatOutput();
      };
      i2.oninput = () => {
        zakatLiabMajor = i2.value;
        renderZakatOutput();
      };
      i3.oninput = () => {
        zakatNisabMajor = i3.value;
        renderZakatOutput();
      };

      profileControls.addEventListener('profilechange',()=>{if(zResultBox.isConnected)renderZakatOutput();});
      renderZakatOutput();
      host.appendChild(card);
    }
  }

  renderSub();
  container.append(navBar, host);
  container.insertBefore(profileControls,container.children[1]??null);
  return container;
}

