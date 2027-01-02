import { safeHtml } from '../safeHtml.js';
import type { AccountClass, Lang, Side } from '../../domain/types.js';
import { CLASSIFICATION_BANK, evaluateClassificationAnswer } from '../../domain/classificationLab.js';
import { validateTrainingAccountTree, type AccountKind, type TrainingAccount } from '../../domain/training.js';

export function renderChartBuilderLabView(lang: Lang, onBack: () => void): HTMLElement {
  const ar = lang === 'ar';
  const root = document.createElement('main');
  root.className = 'container';
  let tab: 'classify' | 'build' = 'classify';
  let idx = 0;
  let chosenClass: AccountClass = 'expense';
  let chosenSide: Side = 'debit';
  let answered = false;
  let tree: TrainingAccount[] = [
    { code: '1000', parentCode: null, name: ar ? 'الأصول (Assets)' : 'Assets', kind: 'asset' },
    { code: '2000', parentCode: null, name: ar ? 'الالتزامات (Liabilities)' : 'Liabilities', kind: 'liability' },
    { code: '3000', parentCode: null, name: ar ? 'حقوق الملكية (Equity)' : 'Equity', kind: 'equity' },
    { code: '4000', parentCode: null, name: ar ? 'الإيرادات (Revenues)' : 'Revenues', kind: 'revenue' },
    { code: '5000', parentCode: null, name: ar ? 'المصروفات (Expenses)' : 'Expenses', kind: 'expense' }
  ];

  const hdr = document.createElement('section');
  hdr.className = 'card';
  hdr.style.cssText = 'display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:.75rem';
  hdr.innerHTML = safeHtml(`<h2 style="margin:0">${ar ? '🌳 مختبر تأسيس شجرة الحسابات وتوجيه البنود' : '🌳 Chart Builder & Account Classification Lab'}</h2>`);
  const back = document.createElement('button');
  back.className = 'btn'; back.style.minHeight = '44px'; back.textContent = ar ? '→ العودة للرئيسية' : '← Back to Home';
  back.onclick = onBack; hdr.appendChild(back);

  const nav = document.createElement('div');
  nav.style.cssText = 'display:flex;gap:.5rem;flex-wrap:wrap;margin-bottom:1rem';
  const host = document.createElement('div');
  root.append(hdr, nav, host);

  function draw(): void {
    nav.replaceChildren();
    for (const [id, tAr, tEn] of [['classify', '1. اختبار توجيه البنود بالتعليل الفوري', '1. Item Classification & Feedback'], ['build', '2. ورشة تأسيس شجرة الحسابات', '2. Build Chart of Accounts']] as const) {
      const b = document.createElement('button');
      b.className = `btn ${tab === id ? 'btn-primary' : ''}`; b.style.minHeight = '44px';
      b.textContent = ar ? tAr : tEn;
      b.onclick = () => { tab = id; draw(); };
      nav.appendChild(b);
    }
    host.replaceChildren();
    if (tab === 'classify') {
      const item = CLASSIFICATION_BANK[idx]!;
      const card = document.createElement('section');
      card.className = 'card';
      card.innerHTML = safeHtml(`
        <span class="badge badge-info">${ar ? `البند ${idx + 1} من ${CLASSIFICATION_BANK.length}` : `Item ${idx + 1} of ${CLASSIFICATION_BANK.length}`}</span>
        <h3 style="margin:.65rem 0 .25rem;color:var(--primary)">${item.nameAr}</h3>
        <p dir="ltr" style="margin:0 0 .85rem;color:var(--muted);font-weight:600">${item.nameEn}</p>
        <div class="grid-2" style="margin-bottom:.85rem">
          <label><strong>${ar ? '1. اختر التصنيف الرئيسي:' : '1. Main Group:'}</strong>
            <select id="cls-grp" style="min-height:44px;margin-top:.3rem">
              <option value="asset" ${chosenClass === 'asset' ? 'selected' : ''}>1. الأصول (Assets)</option>
              <option value="liability" ${chosenClass === 'liability' ? 'selected' : ''}>2. الالتزامات (Liabilities)</option>
              <option value="equity" ${chosenClass === 'equity' ? 'selected' : ''}>3. حقوق الملكية (Equity)</option>
              <option value="revenue" ${chosenClass === 'revenue' ? 'selected' : ''}>4. الإيرادات (Revenues)</option>
              <option value="expense" ${chosenClass === 'expense' ? 'selected' : ''}>5. المصروفات (Expenses)</option>
            </select>
          </label>
          <label><strong>${ar ? '2. اختر الطبيعة المحاسبية:' : '2. Normal Balance:'}</strong>
            <select id="cls-side" style="min-height:44px;margin-top:.3rem">
              <option value="debit" ${chosenSide === 'debit' ? 'selected' : ''}>مدين (Debit)</option>
              <option value="credit" ${chosenSide === 'credit' ? 'selected' : ''}>دائن (Credit)</option>
            </select>
          </label>
        </div>
      `);
      (card.querySelector('#cls-grp') as HTMLSelectElement).onchange = (e) => { chosenClass = (e.target as HTMLSelectElement).value as AccountClass; };
      (card.querySelector('#cls-side') as HTMLSelectElement).onchange = (e) => { chosenSide = (e.target as HTMLSelectElement).value as Side; };

      const row = document.createElement('div');
      row.style.cssText = 'display:flex;gap:.5rem;flex-wrap:wrap';
      const checkBtn = document.createElement('button');
      checkBtn.className = 'btn btn-primary'; checkBtn.style.minHeight = '44px';
      checkBtn.textContent = ar ? '✓ تحقق واعرض التعليل المحاسبي' : '✓ Check & Show Explanation';
      checkBtn.onclick = () => { answered = true; draw(); };
      const nextBtn = document.createElement('button');
      nextBtn.className = 'btn'; nextBtn.style.minHeight = '44px';
      nextBtn.textContent = ar ? 'البند التالي ←' : 'Next Item →';
      nextBtn.onclick = () => { idx = (idx + 1) % CLASSIFICATION_BANK.length; answered = false; draw(); };
      row.append(checkBtn, nextBtn);
      card.appendChild(row);

      if (answered) {
        const res = evaluateClassificationAnswer(item, chosenClass, chosenSide);
        const fb = document.createElement('div');
        fb.className = `feedback-box ${res.correct ? 'success' : 'error'}`;
        fb.innerHTML = safeHtml(`
          <strong>${res.correct ? (ar ? '✅ أحسنت! توجيه محاسبي دقيق 100%' : '✅ Correct Classification!') : (ar ? '❌ توجيه غير دقيق — إليك المكان الصحيح والسبب:' : '❌ Incorrect — See Correct Placement & Reason:')}</strong>
          <p style="margin:.4rem 0"><strong>${ar ? 'الحساب الدقيق:' : 'Exact Account:'}</strong> ${item.expectedSubAccountAr} (${item.expectedSubAccountEn}) • <strong>${ar ? 'الطبيعة:' : 'Side:'}</strong> ${res.expectedSide === 'debit' ? 'مدين (Debit)' : 'دائن (Credit)'}</p>
          <p style="margin:.25rem 0"><strong>${ar ? 'القائمة المالية:' : 'Statement:'}</strong> ${item.statementAr} / ${item.statementEn}</p>
          <p style="margin:.4rem 0 0">💡 <strong>${ar ? 'السبب المحاسبي لتثبيت المعلومة:' : 'Accounting Reason:'}</strong> ${ar ? item.reasonAr : item.reasonEn}</p>
        `);
        card.appendChild(fb);
      }
      host.appendChild(card);
    } else {
      const card = document.createElement('section');
      card.className = 'card';
      card.innerHTML = safeHtml(`<h3 style="margin-top:0">${ar ? 'أضف حسابات فرعية واربطها بالحساب الأب الصحيح:' : 'Add Sub-Accounts & Link to Parent:'}</h3>`);
      const form = document.createElement('div');
      form.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:.5rem;margin-bottom:.75rem';
      form.innerHTML = safeHtml(`
        <input id="t-code" placeholder="${ar ? 'الرمز (مثال: 1110)' : 'Code (e.g. 1110)'}" style="min-height:44px;padding:.5rem;border:1px solid var(--border);border-radius:8px" />
        <input id="t-parent" placeholder="${ar ? 'رمز الأب (مثال: 1000)' : 'Parent (e.g. 1000)'}" style="min-height:44px;padding:.5rem;border:1px solid var(--border);border-radius:8px" />
        <input id="t-name" placeholder="${ar ? 'اسم الحساب (عربي / EN)' : 'Account Name'}" style="min-height:44px;padding:.5rem;border:1px solid var(--border);border-radius:8px" />
        <select id="t-kind" style="min-height:44px"><option value="asset">Asset / أصل</option><option value="liability">Liability / التزام</option><option value="equity">Equity / ملكية</option><option value="revenue">Revenue / إيراد</option><option value="expense">Expense / مصروف</option></select>
      `);
      const addBtn = document.createElement('button');
      addBtn.className = 'btn btn-primary'; addBtn.style.minHeight = '44px';
      addBtn.textContent = ar ? '+ إضافة للشجرة' : '+ Add to Tree';
      addBtn.onclick = () => {
        const code = (form.querySelector('#t-code') as HTMLInputElement).value.trim();
        const p = (form.querySelector('#t-parent') as HTMLInputElement).value.trim();
        const name = (form.querySelector('#t-name') as HTMLInputElement).value.trim();
        const kind = (form.querySelector('#t-kind') as HTMLSelectElement).value as AccountKind;
        if (!code || !name) return;
        tree = [...tree, { code, parentCode: p || null, name, kind }];
        draw();
      };
      form.appendChild(addBtn);
      card.appendChild(form);

      const check = validateTrainingAccountTree(tree);
      const badge = document.createElement('div');
      badge.className = `feedback-box ${check.valid ? 'success' : 'error'}`;
      badge.style.marginBottom = '.75rem';
      badge.textContent = check.valid ? (ar ? '✓ هيكل شجرة الحسابات مترابط وصحيح محاسبياً 100%' : '✓ Chart structure valid 100%') : `⚠️ ${check.errors.join(' | ')}`;
      card.appendChild(badge);

      const tbl = document.createElement('table');
      tbl.className = 'journal-table';
      tbl.innerHTML = safeHtml(`<thead><tr><th>Code</th><th>Parent</th><th>Account</th><th>Class</th></tr></thead><tbody>${tree.map((a) => `<tr><td><strong>${a.code}</strong></td><td>${a.parentCode ?? 'ROOT'}</td><td>${a.name}</td><td>${a.kind}</td></tr>`).join('')}</tbody>`);
      card.appendChild(tbl);
      host.appendChild(card);
    }
  }
  draw();
  return root;
}