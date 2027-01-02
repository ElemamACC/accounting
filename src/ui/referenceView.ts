import { safeHtml } from './safeHtml.js';
import { createSquircleIcon, UI_ICONS } from './components/iconBadges.js';
import type { Lang } from '../domain/types.js';
import {
  ACCOUNTING_RULES,
  CHART_DISCLAIMER,
  EDUCATIONAL_CHART,
  GLOSSARY_TERMS,
  STATEMENT_GUIDES,
  type GuideAccountItem
} from '../domain/referenceData.js';
import { createSpeechController } from './speech.js';

const speech = createSpeechController();

export function renderReferenceView(lang: Lang, onBack: () => void): HTMLElement {
  const container = document.createElement('div');
  container.className = 'container';

  const topCard = document.createElement('div');
  topCard.className = 'card';
  topCard.style.display = 'flex';
  topCard.style.justifyContent = 'space-between';
  topCard.style.alignItems = 'center';
  topCard.style.flexWrap = 'wrap';
  topCard.style.gap = '0.75rem';

  const titleWrap = document.createElement('div');
  titleWrap.innerHTML = safeHtml(`
    <h2 style="margin:0;">${lang === 'ar' ? 'المرجع المحاسبي والقاموس التفاعلي' : 'Accounting Reference & Bilingual Glossary'}</h2>
    <p style="margin:0.25rem 0 0; color:var(--muted); font-size:0.9rem;">
      ${lang === 'ar' ? 'يعمل بالكامل دون اتصال بالإنترنت • موثق بالمصادر المحاسبية' : '100% Offline • Verified with Accounting Sources'}
    </p>
  `);

  const backBtn = document.createElement('button');
  backBtn.className = 'btn';
  backBtn.textContent = lang === 'ar' ? '← العودة للرئيسية' : '← Back to Home';
  backBtn.onclick = onBack;

  topCard.append(titleWrap, backBtn);
  container.appendChild(topCard);

  let activeSubTab: 'rules' | 'chart' | 'glossary' | 'statements' = 'rules'; let flashMode = true; let cardIdx = 0; let flipped = false;
  let searchQuery = '';
  let selectedGroup: 'all' | GuideAccountItem['group'] = 'all';

  const navBar = document.createElement('div');
  navBar.style.display = 'flex';
  navBar.style.flexWrap = 'wrap';
  navBar.style.gap = '0.5rem';
  navBar.style.marginBottom = '1rem';

  const contentHost = document.createElement('div');

  function renderSubContent(): void {
    navBar.replaceChildren();
    const tabs: { id: typeof activeSubTab; label: { ar: string; en: string } }[] = [
      { id: 'rules', label: { ar: '1. القواعد الأساسية (5)', en: '1. Core Rules (5)' } },
      { id: 'chart', label: { ar: '2. شجرة الحسابات التعليمية', en: '2. Educational Chart' } },
      { id: 'glossary', label: { ar: '3. القاموس والنطق (60 مصطلحاً)', en: '3. Glossary & Pronunciation (60)' } },
      { id: 'statements', label: { ar: '4. شرح القوائم المالية', en: '4. Financial Statements Guide' } }
    ];

    for (const tb of tabs) {
      const btn = document.createElement('button');
      btn.className = `btn ${activeSubTab === tb.id ? 'btn-primary' : ''}`;
      btn.classList.add("icon-pill-btn");btn.append(createSquircleIcon(tb.id==="rules"?UI_ICONS.shield:tb.id==="chart"?UI_ICONS.tree:tb.id==="glossary"?UI_ICONS.search:UI_ICONS.summaries,tb.id==="rules"?"teal":tb.id==="chart"?"emerald":tb.id==="glossary"?"sky":"indigo",24),document.createTextNode(tb.label[lang]));
      btn.onclick = () => {
        activeSubTab = tb.id;
        searchQuery = '';
        renderSubContent();
      };
      navBar.appendChild(btn);
    }

    contentHost.replaceChildren();

    if (activeSubTab === 'rules') {
      const modeBar = document.createElement('div');
      modeBar.style.cssText = 'display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.5rem;margin-bottom:0.75rem;';
      const toggleModeBtn = document.createElement('button');
      toggleModeBtn.type = 'button';
      toggleModeBtn.className = 'btn';
      toggleModeBtn.style.minHeight = '44px';
      toggleModeBtn.textContent = flashMode
        ? (lang === 'ar' ? '📋 عرض القائمة الكاملة' : '📋 Show Full List')
        : (lang === 'ar' ? '🃏 وضع البطاقات القابلة للقلب' : '🃏 Flip Flashcards Mode');
      toggleModeBtn.onclick = () => { flashMode = !flashMode; flipped = false; renderSubContent(); };
      modeBar.appendChild(toggleModeBtn);
      contentHost.appendChild(modeBar);

      if (flashMode) {
        const rule = ACCOUNTING_RULES[cardIdx]!;
        const stage = document.createElement('div');
        stage.className = 'flashcard-stage';
        const inner = document.createElement('div');
        inner.className = `flashcard-inner ${flipped ? 'is-flipped' : ''}`;
        inner.setAttribute('role', 'button');
        inner.setAttribute('tabindex', '0');
        inner.setAttribute('aria-label', lang === 'ar' ? 'اضغط لقلب البطاقة' : 'Click to flip flashcard');
        inner.innerHTML = safeHtml(`
          <div class="flashcard-face flashcard-front">
            <div>
              <span class="badge badge-info">${lang === 'ar' ? `بطاقة ${cardIdx + 1} من ${ACCOUNTING_RULES.length}` : `Card ${cardIdx + 1} of ${ACCOUNTING_RULES.length}`}</span>
              <h3 style="margin:0.65rem 0 0.4rem;color:var(--primary);">${rule.title[lang]}</h3>
              <p style="margin:0;font-weight:600;">${rule.question[lang]}</p>
            </div>
            <small style="color:var(--muted);">🔄 ${lang === 'ar' ? 'انقر على البطاقة لقلبها وكشف الإجابة والشرح' : 'Tap card to flip and reveal answer & explanation'}</small>
          </div>
          <div class="flashcard-face flashcard-back">
            <div>
              <span class="badge badge-success">✓ ${lang === 'ar' ? 'الإجابة والقاعدة' : 'Answer & Rule'}</span>
              <p style="margin:0.6rem 0 0.4rem;font-weight:700;color:var(--success);">${rule.answer[lang]}</p>
              <p style="margin:0 0 0.4rem;font-size:0.9rem;">${rule.summary[lang]}</p>
              <p style="margin:0;font-size:0.85rem;color:var(--muted);"><strong>${lang === 'ar' ? 'مثال:' : 'Example:'}</strong> ${rule.example[lang]}</p>
            </div>
            <small style="color:var(--muted);">📚 ${rule.source[lang]} (${rule.reviewedAt})</small>
          </div>
        `);
        const flipCard = () => { flipped = !flipped; inner.classList.toggle('is-flipped', flipped); };
        inner.onclick = flipCard;
        inner.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flipCard(); } };
        stage.appendChild(inner);

        const nav = document.createElement('div');
        nav.className = 'flashcard-nav';
        const prevBtn = document.createElement('button');
        prevBtn.type = 'button'; prevBtn.className = 'btn'; prevBtn.style.minHeight = '44px';
        prevBtn.textContent = lang === 'ar' ? '→ السابقة' : '← Previous';
        prevBtn.onclick = () => { cardIdx = (cardIdx - 1 + ACCOUNTING_RULES.length) % ACCOUNTING_RULES.length; flipped = false; renderSubContent(); };

        const flipBtn = document.createElement('button');
        flipBtn.type = 'button'; flipBtn.className = 'btn btn-primary'; flipBtn.style.minHeight = '44px';
        flipBtn.textContent = lang === 'ar' ? '🔄 اقلب البطاقة' : '🔄 Flip Card';
        flipBtn.onclick = flipCard;

        const nextBtn = document.createElement('button');
        nextBtn.type = 'button'; nextBtn.className = 'btn'; nextBtn.style.minHeight = '44px';
        nextBtn.textContent = lang === 'ar' ? 'التالية ←' : 'Next →';
        nextBtn.onclick = () => { cardIdx = (cardIdx + 1) % ACCOUNTING_RULES.length; flipped = false; renderSubContent(); };

        nav.append(prevBtn, flipBtn, nextBtn);
        contentHost.append(stage, nav);
      } else {
        for (const rule of ACCOUNTING_RULES) {
          const card = document.createElement('div');
          card.className = 'card';
          card.innerHTML = safeHtml(`<h3 style="margin-top:0;color:var(--primary);">${rule.title[lang]}</h3><p>${rule.summary[lang]}</p><div class="doc-box"><strong>${lang === 'ar' ? 'مثال عملي:' : 'Example:'}</strong> ${rule.example[lang]}</div><details style="margin:0.75rem 0;padding:0.65rem;border:1px solid var(--border);border-radius:8px;"><summary style="cursor:pointer;font-weight:600;">${rule.question[lang]}</summary><p style="margin:0.5rem 0 0;color:var(--success);font-weight:600;">✓ ${rule.answer[lang]}</p></details><small style="color:var(--muted);display:block;">📚 ${lang === 'ar' ? 'المصدر:' : 'Source:'} ${rule.source[lang]} • ${lang === 'ar' ? 'تاريخ المراجعة:' : 'Reviewed:'} ${rule.reviewedAt}</small>`);
          contentHost.appendChild(card);
        }
      }
    } else if (activeSubTab === 'chart') {
      const card = document.createElement('div');
      card.className = 'card';

      const note = document.createElement('div');
      note.className = 'feedback-box';
      note.style.marginTop = '0';
      note.style.marginBottom = '1rem';
      note.textContent = CHART_DISCLAIMER[lang];
      card.appendChild(note);

      const filterRow = document.createElement('div');
      filterRow.style.display = 'flex';
      filterRow.style.flexWrap = 'wrap';
      filterRow.style.gap = '0.5rem';
      filterRow.style.marginBottom = '1rem';

      const searchInput = document.createElement('input');
      searchInput.type = 'text';
      searchInput.placeholder = lang === 'ar' ? 'ابحث برمز الحساب أو اسمه...' : 'Search by code or name...';
      searchInput.value = searchQuery;
      searchInput.style.flex = '1';
      searchInput.style.minWidth = '200px';
      searchInput.style.padding = '0.5rem';
      searchInput.style.border = '1px solid #cbd5e1';
      searchInput.style.borderRadius = '6px';
      searchInput.oninput = () => {
        searchQuery = searchInput.value.trim().toLowerCase();
        renderChartRows();
      };

      const groupSelect = document.createElement('select');
      groupSelect.style.width = 'auto';
      const groups: { val: typeof selectedGroup; label: { ar: string; en: string } }[] = [
        { val: 'all', label: { ar: 'كل المجموعات الخمس', en: 'All 5 Groups' } },
        { val: 'asset', label: { ar: '1. الأصول (Assets)', en: '1. Assets' } },
        { val: 'liability', label: { ar: '2. الالتزامات (Liabilities)', en: '2. Liabilities' } },
        { val: 'equity', label: { ar: '3. حقوق الملكية (Equity)', en: '3. Equity' } },
        { val: 'revenue', label: { ar: '4. الإيرادات (Revenues)', en: '4. Revenues' } },
        { val: 'expense', label: { ar: '5. المصروفات (Expenses)', en: '5. Expenses' } }
      ];
      for (const g of groups) {
        const opt = document.createElement('option');
        opt.value = g.val;
        opt.textContent = g.label[lang];
        if (g.val === selectedGroup) opt.selected = true;
        groupSelect.appendChild(opt);
      }
      groupSelect.onchange = () => {
        selectedGroup = groupSelect.value as typeof selectedGroup;
        renderChartRows();
      };

      filterRow.append(searchInput, groupSelect);
      card.appendChild(filterRow);

      const tableWrap = document.createElement('div');
      card.appendChild(tableWrap);

      function renderChartRows(): void {
        const filtered = EDUCATIONAL_CHART.filter((item) => {
          if (selectedGroup !== 'all' && item.group !== selectedGroup) return false;
          if (!searchQuery) return true;
          return (
            item.code.includes(searchQuery) ||
            item.name.ar.toLowerCase().includes(searchQuery) ||
            item.name.en.toLowerCase().includes(searchQuery)
          );
        });

        const table = document.createElement('table');
        table.className = 'journal-table';
        table.innerHTML = safeHtml(`
          <thead>
            <tr>
              <th>${lang === 'ar' ? 'الرمز' : 'Code'}</th>
              <th>${lang === 'ar' ? 'اسم الحساب' : 'Account Name'}</th>
              <th>${lang === 'ar' ? 'الطبيعة' : 'Normal'}</th>
              <th>${lang === 'ar' ? 'الوصف' : 'Description'}</th>
            </tr>
          </thead>
          <tbody>
            ${filtered
              .map(
                (acc) => `
              <tr>
                <td><strong>${acc.code}</strong></td>
                <td>${acc.name[lang]}</td>
                <td><span class="badge ${acc.normalSide === 'debit' ? 'badge-info' : 'badge-success'}">${
                  acc.normalSide === 'debit' ? (lang === 'ar' ? 'مدين' : 'Debit') : lang === 'ar' ? 'دائن' : 'Credit'
                }</span></td>
                <td>${acc.description[lang]}</td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        `);
        tableWrap.replaceChildren();
        tableWrap.appendChild(table);
      }

      renderChartRows();
      contentHost.appendChild(card);
    } else if (activeSubTab === 'glossary') {
      const card = document.createElement('div');
      card.className = 'card';

      const searchInput = document.createElement('input');
      searchInput.type = 'text';
      searchInput.placeholder = lang === 'ar' ? 'ابحث في 60 مصطلحاً بالعربية أو الإنجليزية...' : 'Search 60 terms in Arabic or English...';
      searchInput.value = searchQuery;
      searchInput.style.width = '100%';
      searchInput.style.padding = '0.6rem';
      searchInput.style.marginBottom = '1rem';
      searchInput.style.border = '1px solid #cbd5e1';
      searchInput.style.borderRadius = '6px';

      const listWrap = document.createElement('div');
      listWrap.className = 'grid-2';

      const canSpeak = speech.isSupported();

      function renderTerms(): void {
        const filtered = GLOSSARY_TERMS.filter((t) => {
          if (!searchQuery) return true;
          return (
            t.ar.toLowerCase().includes(searchQuery) ||
            t.en.toLowerCase().includes(searchQuery) ||
            t.display.toLowerCase().includes(searchQuery)
          );
        });

        listWrap.replaceChildren();
        for (const term of filtered) {
          const item = document.createElement('div');
          item.style.border = '1px solid var(--border)';
          item.style.borderRadius = '8px';
          item.style.padding = '0.85rem';
          item.style.display = 'flex';
          item.style.justifyContent = 'space-between';
          item.style.alignItems = 'center';
          item.style.gap = '0.5rem';

          const info = document.createElement('div');
          info.innerHTML = safeHtml(`
            <strong style="display:block; color:var(--primary);">${term.ar}</strong>
            <span dir="ltr" style="display:inline-block; font-weight:600; font-size:0.95rem;">${term.display}</span>
            <small style="display:block; color:var(--muted); margin-top:0.2rem;">
              ${lang === 'ar' ? 'النطق بالعربية:' : 'Arabic Phonetic:'} <strong>${term.phoneticAr}</strong>
            </small>
          `);
          item.appendChild(info);

          if (canSpeak) {
            const speakBtn = document.createElement('button');
            speakBtn.className = 'btn';
            speakBtn.style.minWidth = '44px';
            speakBtn.style.minHeight = '44px';
            speakBtn.title = lang === 'ar' ? 'استماع للنطق الإنجليزي' : 'Listen to English pronunciation';
            speakBtn.textContent = '🔊';
            speakBtn.onclick = () => speech.speakEnglish(term.speech);
            item.appendChild(speakBtn);
          }

          listWrap.appendChild(item);
        }
      }

      searchInput.oninput = () => {
        searchQuery = searchInput.value.trim().toLowerCase();
        renderTerms();
      };

      renderTerms();
      card.append(searchInput, listWrap);
      contentHost.appendChild(card);
    } else if (activeSubTab === 'statements') {
      for (const st of STATEMENT_GUIDES) {
        const card = document.createElement('div');
        card.className = 'card';
        card.innerHTML = safeHtml(`
          <h3 style="margin-top:0; color:var(--primary);">${st.title[lang]}</h3>
          <p>${st.explanation[lang]}</p>
          <div style="margin:0.75rem 0;">
            <audio controls preload="none" src="${st.audioPath}" style="width:100%; max-width:360px; height:36px;"></audio>
          </div>
          <small style="color:var(--muted);">
            📚 ${st.source[lang]} • ${st.reviewedAt}
          </small>
        `);
        contentHost.appendChild(card);
      }
    }
  }

  renderSubContent();
  container.append(navBar, contentHost);
  return container;
}

