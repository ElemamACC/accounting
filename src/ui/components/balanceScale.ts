import { safeHtml } from '../safeHtml.js';
import type { AccountDef, JournalLine, Lang } from '../../domain/types.js';
import { formatMoney, pickText } from '../../i18n/strings.js';

export function renderLiveBalanceWidget(lines: JournalLine[], accounts: AccountDef[], minorUnit: number, currency: string, lang: Lang): HTMLElement {
  const ar = lang === 'ar';
  const wrap = document.createElement('div');
  wrap.className = 'live-balance-widget';
  let dr = 0, cr = 0;
  const byAcc = new Map<string, { dr: number; cr: number }>();
  for (const l of lines) {
    if (l.side === 'debit') dr += l.amount; else cr += l.amount;
    const cur = byAcc.get(l.account) ?? { dr: 0, cr: 0 };
    if (l.side === 'debit') cur.dr += l.amount; else cur.cr += l.amount;
    byAcc.set(l.account, cur);
  }
  const total = dr + cr;
  const drPct = total > 0 ? Math.round((dr / total) * 100) : 50;
  const diff = Math.abs(dr - cr);
  const balanced = dr > 0 && diff === 0;
  const stateCls = total === 0 ? 'is-empty' : balanced ? 'is-balanced' : 'is-unbalanced';

  wrap.innerHTML = safeHtml(`
    <div class="balance-scale-header">
      <span>${ar ? '⚖️ ميزان القيد البصري الحي' : '⚖️ Live Entry Balance Scale'}</span>
      <span class="badge ${balanced ? 'badge-success' : total === 0 ? 'badge-info' : 'badge-danger'}">
        ${total === 0 ? (ar ? 'بانتظار الإدخال' : 'Awaiting input') : balanced ? (ar ? 'متوازن 100% ✓' : 'Balanced 100% ✓') : `${ar ? 'الفرق:' : 'Diff:'} ${formatMoney(diff, minorUnit, currency, lang)}`}
      </span>
    </div>
    <div class="balance-scale-track ${stateCls}" role="progressbar" aria-valuenow="${drPct}" aria-valuemin="0" aria-valuemax="100">
      <div class="balance-scale-dr" style="width:${drPct}%">${ar ? 'مدين' : 'Dr'} ${drPct}%</div>
      <div class="balance-scale-cr" style="width:${100 - drPct}%">${ar ? 'دائن' : 'Cr'} ${100 - drPct}%</div>
    </div>
  `);

  if (byAcc.size > 0) {
    const accMap = new Map(accounts.map((a) => [a.code, pickText(a.name, lang)]));
    const grid = document.createElement('div');
    grid.className = 't-accounts-grid';
    for (const [code, vals] of byAcc.entries()) {
      const card = document.createElement('div');
      card.className = 't-account-card';
      card.innerHTML = safeHtml(`<div class="t-acc-title">${code} — ${accMap.get(code) ?? code}</div><div class="t-acc-body"><div class="t-side-dr"><span>${ar ? 'مدين' : 'Dr'}</span><strong>${vals.dr > 0 ? formatMoney(vals.dr, minorUnit, currency, lang) : '—'}</strong></div><div class="t-side-cr"><span>${ar ? 'دائن' : 'Cr'}</span><strong>${vals.cr > 0 ? formatMoney(vals.cr, minorUnit, currency, lang) : '—'}</strong></div></div>`);
      grid.appendChild(card);
    }
    wrap.appendChild(grid);
  }
  return wrap;
}