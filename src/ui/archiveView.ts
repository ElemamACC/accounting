import { safeHtml } from './safeHtml.js';
import { createSquircleIcon, UI_ICONS } from './components/iconBadges.js';
import type { Lang } from '../domain/types.js';
import {
  ARCHIVE_EXERCISES,
  ARCHIVE_FOLDERS,
  INITIAL_MASTER_INDEX,
  evaluateArchiveExercise,
  type ArchiveExerciseResult,
  type ArchiveFolderId
} from '../domain/archiveLab.js';
import {
  buildArchiveFoldersZip,
  buildExcelTemplate,
  type ExcelTemplateId
} from '../domain/generators.js';

function triggerDownloadOrShare(
  bytes: Uint8Array,
  fileName: string,
  mimeType: string
): void {
  const safeCopy = new Uint8Array(bytes.byteLength);
  safeCopy.set(bytes);
  const blob = new Blob([safeCopy.buffer], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function renderArchiveLabView(lang: Lang, onBack: () => void): HTMLElement {
  const container = document.createElement('div');
  container.className = 'container';

  let activeTab: 'tree' | 'exercise' | 'index' | 'templates' = 'tree';
  let exerciseIdx = 0;
  let fileNameInput = '';
  let selectedFolder: ArchiveFolderId = '01_Companies/Customers';
  let lastEval: ArchiveExerciseResult | null = null;
  const savedArc = JSON.parse(localStorage.getItem('elemamacc-archive-scores') || '[]') as [string, number][]; const exerciseScores = new Map<string, number>(savedArc);
  let indexSearch = '';

  const topCard = document.createElement('div');
  topCard.className = 'card';
  topCard.style.display = 'flex';
  topCard.style.justifyContent = 'space-between';
  topCard.style.alignItems = 'center';
  topCard.style.flexWrap = 'wrap';
  topCard.style.gap = '0.75rem';

  const titleWrap = document.createElement('div');
  titleWrap.innerHTML = safeHtml(`
    <h2 style="margin:0;">${lang === 'ar' ? 'مختبر الأرشفة المحاسبية وقوالب Excel' : 'Accounting Archive Lab & Excel Templates'}</h2>
    <p style="margin:0.25rem 0 0; color:var(--muted); font-size:0.88rem;">
      ${
        lang === 'ar'
          ? 'محاكاة آمنة داخل التطبيق (لا تلمس ملفات جهازك) • نتيجة المختبر منفصلة عن المستوى المحاسبي'
          : 'Safe in-app simulation (never touches device files) • Lab score is separate from accounting level'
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

  const navBar = document.createElement('div');
  navBar.style.display = 'flex';
  navBar.style.flexWrap = 'wrap';
  navBar.style.gap = '0.5rem';
  navBar.style.marginBottom = '1rem';

  const host = document.createElement('div');

  function renderSub(): void {
    navBar.replaceChildren();
    const tabs: { id: typeof activeTab; label: { ar: string; en: string } }[] = [
      { id: 'tree', label: { ar: '1. شجرة الأرشفة وتنزيل ZIP', en: '1. Folder Tree & ZIP' } },
      { id: 'exercise', label: { ar: '2. تمارين التسمية والتصنيف', en: '2. Naming Exercises' } },
      { id: 'index', label: { ar: '3. الفهرس المركزي القابل للبحث', en: '3. Searchable Master Index' } },
      { id: 'templates', label: { ar: '4. قوالب Excel بمعادلات (.xlsx)', en: '4. Excel Templates (.xlsx)' } }
    ];

    for (const tb of tabs) {
      const btn = document.createElement('button');
      btn.className = `btn ${activeTab === tb.id ? 'btn-primary' : ''}`;
      btn.style.minHeight = '44px';
      btn.classList.add("icon-pill-btn");btn.append(createSquircleIcon(tb.id==="tree"?UI_ICONS.folder:tb.id==="exercise"?UI_ICONS.check:tb.id==="index"?UI_ICONS.search:UI_ICONS.table,tb.id==="tree"?"amber":tb.id==="exercise"?"emerald":tb.id==="index"?"sky":"teal",24),document.createTextNode(tb.label[lang]));
      btn.onclick = () => {
        activeTab = tb.id;
        renderSub();
      };
      navBar.appendChild(btn);
    }

    host.replaceChildren();

    if (activeTab === 'tree') {
      const card = document.createElement('div');
      card.className = 'card';
      card.innerHTML = safeHtml(`
        <h3 style="margin-top:0;">${lang === 'ar' ? 'الهيكل القياسي للأرشفة المحاسبية' : 'Standard Accounting Archive Structure'}</h3>
        <p style="color:var(--muted); font-size:0.9rem;">
          ${
            lang === 'ar'
              ? 'القاعدة القياسية لتسمية كل ملف: YYYY-MM-DD_القسم_الطرف_الرقم.pdf'
              : 'Standard file naming rule: YYYY-MM-DD_Section_Party_Number.pdf'
          }
        </p>
      `);

      const zipBtn = document.createElement('button');
      zipBtn.className = 'btn btn-primary';
      zipBtn.style.minHeight = '44px';
      zipBtn.style.marginBottom = '1rem';
      zipBtn.textContent =
        lang === 'ar'
          ? '⬇️ تنزيل هيكل المجلدات جاهزاً (Archive_Structure.zip)'
          : '⬇️ Download Ready Folder Structure (Archive_Structure.zip)';
      zipBtn.onclick = () => {
        const zipBytes = buildArchiveFoldersZip();
        triggerDownloadOrShare(zipBytes, 'ElemamACC_Archive_Structure.zip', 'application/zip');
      };
      card.appendChild(zipBtn);

      for (const folder of ARCHIVE_FOLDERS) {
        const row = document.createElement('div');
        row.style.border = '1px solid var(--border)';
        row.style.borderRadius = '8px';
        row.style.padding = '0.85rem';
        row.style.marginBottom = '0.6rem';
        row.style.background = 'var(--surface)';
        row.innerHTML = safeHtml(`
          <strong dir="ltr" style="display:inline-block; color:var(--primary);">📁 ${folder.label[lang]}</strong>
          <p style="margin:0.35rem 0 0; font-size:0.9rem;">${folder.description[lang]}</p>
        `);
        card.appendChild(row);
      }

      host.appendChild(card);
    } else if (activeTab === 'exercise') {
      const ex = ARCHIVE_EXERCISES[exerciseIdx]!;
      const avgLab =
        exerciseScores.size === 0
          ? 0
          : Math.round(
              Array.from(exerciseScores.values()).reduce((a, b) => a + b, 0) /
                exerciseScores.size
            );

      const card = document.createElement('div');
      card.className = 'card';
      card.innerHTML = safeHtml(`
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem;">
          <span class="badge badge-info">${lang === 'ar' ? 'تمرين' : 'Exercise'} ${exerciseIdx + 1} / ${ARCHIVE_EXERCISES.length}</span>
          <span class="badge badge-success">${lang === 'ar' ? 'نتيجة المختبر (مستقلة):' : 'Lab Score (Separate):'} ${avgLab}%</span>
        </div>
        <h3 style="margin:0.75rem 0 0.5rem;">${ex.prompt[lang]}</h3>
        <p style="font-size:0.88rem; color:var(--muted);">💡 ${ex.hint[lang]}</p>
      `);

      const nameLabel = document.createElement('label');
      nameLabel.style.display = 'block';
      nameLabel.style.fontWeight = '600';
      nameLabel.style.marginBottom = '0.35rem';
      nameLabel.textContent =
        lang === 'ar'
          ? '1. اكتب اسم الملف القياسي (YYYY-MM-DD_Section_Party_Number.pdf):'
          : '1. Enter standard filename (YYYY-MM-DD_Section_Party_Number.pdf):';

      const nameInput = document.createElement('input');
      nameInput.type = 'text';
      nameInput.dir = 'ltr';
      nameInput.placeholder = '2026-02-12_Sales_AlWaha_INV105.pdf';
      nameInput.value = fileNameInput;
      nameInput.style.width = '100%';
      nameInput.style.minHeight = '44px';
      nameInput.style.padding = '0.55rem';
      nameInput.style.border = '1px solid #cbd5e1';
      nameInput.style.borderRadius = '6px';
      nameInput.style.marginBottom = '0.85rem';
      nameInput.oninput = () => {
        fileNameInput = nameInput.value;
      };

      const folderLabel = document.createElement('label');
      folderLabel.style.display = 'block';
      folderLabel.style.fontWeight = '600';
      folderLabel.style.marginBottom = '0.35rem';
      folderLabel.textContent =
        lang === 'ar' ? '2. اختر المجلد الصحيح لحفظ الملف:' : '2. Select target folder:';

      const folderSelect = document.createElement('select');
      folderSelect.style.minHeight = '44px';
      folderSelect.style.marginBottom = '1rem';
      for (const f of ARCHIVE_FOLDERS) {
        const opt = document.createElement('option');
        opt.value = f.id;
        opt.textContent = f.label[lang];
        if (f.id === selectedFolder) opt.selected = true;
        folderSelect.appendChild(opt);
      }
      folderSelect.onchange = () => {
        selectedFolder = folderSelect.value as ArchiveFolderId;
      };

      const btnRow = document.createElement('div');
      btnRow.style.display = 'flex';
      btnRow.style.flexWrap = 'wrap';
      btnRow.style.gap = '0.6rem';

      const checkBtn = document.createElement('button');
      checkBtn.className = 'btn btn-primary';
      checkBtn.style.minHeight = '44px';
      checkBtn.textContent = lang === 'ar' ? 'تحقق من التسمية والمكان' : 'Verify Name & Folder';
      checkBtn.onclick = () => {
        lastEval = evaluateArchiveExercise(ex, fileNameInput, selectedFolder);
        exerciseScores.set(ex.id, lastEval.score); localStorage.setItem('elemamacc-archive-scores', JSON.stringify([...exerciseScores.entries()]));
        renderSub();
      };

      const nextBtn = document.createElement('button');
      nextBtn.className = 'btn';
      nextBtn.style.minHeight = '44px';
      nextBtn.textContent = lang === 'ar' ? 'التمرين التالي →' : 'Next Exercise →';
      nextBtn.onclick = () => {
        exerciseIdx = (exerciseIdx + 1) % ARCHIVE_EXERCISES.length;
        fileNameInput = '';
        lastEval = null;
        renderSub();
      };

      btnRow.append(checkBtn, nextBtn);
      card.append(nameLabel, nameInput, folderLabel, folderSelect, btnRow);

      if (lastEval) {
        const fb = document.createElement('div');
        fb.className = `feedback-box ${lastEval.passed ? 'success' : 'error'}`;
        const errLabels: Record<string, { ar: string; en: string }> = {
          INVALID_FORMAT: {
            ar: 'صيغة الاسم غير مطابقة للنمط YYYY-MM-DD_Section_Party_Number.pdf',
            en: 'Filename does not match YYYY-MM-DD_Section_Party_Number.pdf'
          },
          WRONG_DATE: { ar: 'التاريخ غير مطابق', en: 'Incorrect date part' },
          WRONG_SECTION: { ar: 'رمز القسم غير مطابق', en: 'Incorrect section part' },
          WRONG_PARTY: { ar: 'اسم الطرف غير مطابق', en: 'Incorrect party part' },
          WRONG_NUMBER: { ar: 'رقم المستند غير مطابق', en: 'Incorrect document number part' },
          WRONG_FOLDER: { ar: 'المجلد المختار غير صحيح', en: 'Incorrect destination folder' }
        };

        const details = lastEval.errors
          .map((code) => errLabels[code]?.[lang] ?? code)
          .join(' • ');

        fb.innerHTML = safeHtml(lastEval.passed
          ? `<strong>✓ ${lang === 'ar' ? 'ممتاز! اسم الملف والمجلد صحيحان 100%.' : 'Excellent! Filename and folder are 100% correct.'}</strong>`
          : `<strong>${lang === 'ar' ? `الدرجة: ${lastEval.score}/100` : `Score: ${lastEval.score}/100`}</strong>
             <p style="margin:0.35rem 0 0;">${details}</p>
             <p style="margin:0.35rem 0 0; font-size:0.88rem;">${lang === 'ar' ? 'الإجابة النموذجية:' : 'Expected:'} <code dir="ltr">${ex.expectedFileName}</code> → <code dir="ltr">${ex.expectedFolder}</code></p>`);
        card.appendChild(fb);
      }

      host.appendChild(card);
    } else if (activeTab === 'index') {
      const card = document.createElement('div');
      card.className = 'card';

      const searchInput = document.createElement('input');
      searchInput.type = 'text';
      searchInput.placeholder =
        lang === 'ar'
          ? 'ابحث برقم المرجع، الطرف، القسم، المجلد، أو اسم الملف...'
          : 'Search by ref code, party, section, folder, or filename...';
      searchInput.value = indexSearch;
      searchInput.style.width = '100%';
      searchInput.style.minHeight = '44px';
      searchInput.style.padding = '0.55rem';
      searchInput.style.border = '1px solid #cbd5e1';
      searchInput.style.borderRadius = '6px';
      searchInput.style.marginBottom = '1rem';

      const tableWrap = document.createElement('div');
      tableWrap.style.overflowX = 'auto';

      function renderIndexTable(): void {
        const q = indexSearch.trim().toLowerCase();
        const filtered = INITIAL_MASTER_INDEX.filter((row) => {
          if (!q) return true;
          return (
            row.refCode.toLowerCase().includes(q) ||
            row.date.includes(q) ||
            row.section.ar.toLowerCase().includes(q) ||
            row.section.en.toLowerCase().includes(q) ||
            row.party.ar.toLowerCase().includes(q) ||
            row.party.en.toLowerCase().includes(q) ||
            row.folder.toLowerCase().includes(q) ||
            row.fileName.toLowerCase().includes(q)
          );
        });

        tableWrap.innerHTML = safeHtml(`
          <table class="journal-table">
            <thead>
              <tr>
                <th>${lang === 'ar' ? 'المرجع' : 'Ref'}</th>
                <th>${lang === 'ar' ? 'التاريخ' : 'Date'}</th>
                <th>${lang === 'ar' ? 'القسم' : 'Section'}</th>
                <th>${lang === 'ar' ? 'الطرف' : 'Party'}</th>
                <th>${lang === 'ar' ? 'المجلد' : 'Folder'}</th>
                <th>${lang === 'ar' ? 'اسم الملف' : 'File Name'}</th>
                <th>${lang === 'ar' ? 'المبلغ (LYD)' : 'Amount (LYD)'}</th>
              </tr>
            </thead>
            <tbody>
              ${filtered
                .map(
                  (r) => `
                <tr>
                  <td><strong>${r.refCode}</strong></td>
                  <td>${r.date}</td>
                  <td>${r.section[lang]}</td>
                  <td>${r.party[lang]}</td>
                  <td dir="ltr"><code>${r.folder}</code></td>
                  <td dir="ltr"><code>${r.fileName}</code></td>
                  <td>${r.amountLyd}</td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        `);
      }

      searchInput.oninput = () => {
        indexSearch = searchInput.value;
        renderIndexTable();
      };

      renderIndexTable();
      card.append(searchInput, tableWrap);
      host.appendChild(card);
    } else if (activeTab === 'templates') {
      const card = document.createElement('div');
      card.className = 'card';
      card.innerHTML = safeHtml(`
        <h3 style="margin-top:0;">${lang === 'ar' ? 'قوالب Excel المحاسبية الجاهزة (.xlsx)' : 'Ready Accounting Excel Templates (.xlsx)'}</h3>
        <p style="color:var(--muted); font-size:0.9rem;">
          ${
            lang === 'ar'
              ? 'تُولّد محلياً دون اتصال بالإنترنت وتعمل مباشرة في Excel مع معادلات الجمع والتحقق من التوازن.'
              : 'Generated offline locally and opens directly in Excel with live SUM, COUNTA, and balance-check formulas.'
          }
        </p>
      `);

      const templates: {
        id: ExcelTemplateId;
        title: { ar: string; en: string };
        desc: { ar: string; en: string };
      }[] = [
        {
          id: 'master_index',
          title: { ar: '1. قالب فهرس الأرشيف المركزي (00_Master_Index)', en: '1. Master Archive Index Template' },
          desc: {
            ar: 'يتضمن معادلات COUNTA لعد المستندات و SUM لإجمالي المبالغ.',
            en: 'Includes COUNTA document counter and SUM amount formulas.'
          }
        },
        {
          id: 'journal',
          title: { ar: '2. قالب دفتر قيود اليومية (Journal Entries)', en: '2. General Journal Entries Template' },
          desc: {
            ar: 'يتضمن معادلات SUM للمدين والدائن ومعادلة IF للتحقق التلقائي من التوازن.',
            en: 'Includes SUM formulas for Debit/Credit and IF automatic balance verification.'
          }
        },
        {
          id: 'trial_balance',
          title: { ar: '3. قالب ميزان المراجعة بالأرصدة (Trial Balance)', en: '3. Trial Balance Template' },
          desc: {
            ar: 'يتضمن معادلات تجميع الأرصدة المدينة والدائنة ومطابقة التوازن.',
            en: 'Includes debit/credit balance summation and balance-check formulas.'
          }
        }
      ];

      for (const tpl of templates) {
        const box = document.createElement('div');
        box.style.border = '1px solid var(--border)';
        box.style.borderRadius = '8px';
        box.style.padding = '1rem';
        box.style.marginBottom = '0.75rem';
        box.style.display = 'flex';
        box.style.justifyContent = 'space-between';
        box.style.alignItems = 'center';
        box.style.flexWrap = 'wrap';
        box.style.gap = '0.75rem';

        const info = document.createElement('div');
        info.innerHTML = safeHtml(`<strong>${tpl.title[lang]}</strong><p style="margin:0.3rem 0 0; font-size:0.88rem; color:var(--muted);">${tpl.desc[lang]}</p>`);

        const dlBtn = document.createElement('button');
        dlBtn.className = 'btn btn-primary';
        dlBtn.style.minHeight = '44px';
        dlBtn.textContent = lang === 'ar' ? '⬇️ تنزيل (.xlsx)' : '⬇️ Download (.xlsx)';
        dlBtn.onclick = () => {
          const built = buildExcelTemplate(tpl.id);
          triggerDownloadOrShare(
            built.bytes,
            built.fileName,
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
          );
        };

        box.append(info, dlBtn);
        card.appendChild(box);
      }

      host.appendChild(card);
    }
  }

  renderSub();
  container.append(navBar, host);
  return container;
}
