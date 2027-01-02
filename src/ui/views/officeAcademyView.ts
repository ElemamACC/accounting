import { safeHtml } from '../safeHtml.js';
import type { Lang } from '../../domain/types.js';
import { OFFICE_BOOKS, type GuideBook } from '../../domain/officeBooks.js';

export function renderOfficeAcademyView(lang: Lang, onBack: () => void): HTMLElement {
  const ar = lang === 'ar';
  const root = document.createElement('main');
  root.className = 'container';
  let selId = 'excel';

  const hdr = document.createElement('section');
  hdr.className = 'card';
  hdr.style.cssText = 'display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:.75rem';
  hdr.innerHTML = safeHtml(`<h2 style="margin:0">${ar ? '📚 أكاديمية الأوفيس وتحليل البيانات (5 أدلة PDF)' : '📚 Office & Data Analysis Academy (5 PDF Guides)'}</h2>`);
  const back = document.createElement('button');
  back.className = 'btn'; back.style.minHeight = '44px'; back.textContent = ar ? '→ العودة للرئيسية' : '← Back to Home';
  back.onclick = onBack; hdr.appendChild(back);

  const nav = document.createElement('div');
  nav.style.cssText = 'display:flex;gap:.45rem;flex-wrap:wrap;margin-bottom:1rem';
  const host = document.createElement('div');
  root.append(hdr, nav, host);

  function printGuide(book: GuideBook): void {
    const w = window.open('', '_blank', 'width=850,height=700');
    if (!w) return;
    const rows = book.items.map((it) => `<tr><td style="font-size:18px;text-align:center;font-weight:bold;color:${book.color}">${it.icon}</td><td><strong>${it.arTitle}</strong><br/><span dir="ltr">${it.enTitle}</span></td><td>${it.usage}</td><td dir="ltr"><code>${it.example}</code></td></tr>`).join('');
    w.document.write(`<html dir="rtl"><head><title>${book.arName}</title><style>body{font-family:Tahoma,sans-serif;padding:24px}h1{color:${book.color};border-bottom:3px solid ${book.color}}table{width:100%;border-collapse:collapse;margin-top:12px}th,td{border:1px solid #cbd5e1;padding:8px;text-align:right;font-size:12px}th{background:#f1f5f9}</style></head><body><h1>${book.arName} — ${book.enName}</h1><table><thead><tr><th>الأيقونة</th><th>الأداة (عربي / EN)</th><th>الاستخدام المحاسبي</th><th>مثال</th></tr></thead><tbody>${rows}</tbody></table></body></html>`);
    w.document.close();
    void w.document.fonts.ready.then(()=>w.print());
  }

  function draw(): void {
    nav.replaceChildren();
    for (const b of OFFICE_BOOKS) {
      const btn = document.createElement('button');
      btn.className = `btn ${b.id === selId ? 'btn-primary' : ''}`; btn.style.minHeight = '44px';
      btn.textContent = ar ? b.arName : b.enName;
      btn.onclick = () => { selId = b.id; draw(); };
      nav.appendChild(btn);
    }
    const book = OFFICE_BOOKS.find((b) => b.id === selId) ?? OFFICE_BOOKS[0]!;
    host.replaceChildren();
    const card = document.createElement('section');
    card.className = 'card';
    const top = document.createElement('div');
    top.style.cssText = 'display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:.6rem;margin-bottom:1rem';
    top.innerHTML = safeHtml(`<div><h3 style="margin:0;color:${book.color}">${book.arName}</h3><small dir="ltr" style="color:var(--muted);font-weight:700">${book.enName}</small></div>`);
    const pdfBtn = document.createElement('button');
    pdfBtn.className = 'btn btn-primary'; pdfBtn.style.minHeight = '44px';
    pdfBtn.textContent = ar ? '📥 تحميل كملف PDF منسق' : '📥 Download PDF Guide';
    pdfBtn.onclick = () => printGuide(book);
    top.appendChild(pdfBtn); card.appendChild(top);

    const grid = document.createElement('div');
    grid.className = 'grid-2';
    for (const it of book.items) {
      const box = document.createElement('div');
      box.className = 'doc-box'; box.style.margin = '0';
      box.innerHTML = safeHtml(`<div style="display:flex;align-items:center;gap:.6rem;margin-bottom:.4rem"><span style="display:inline-grid;place-items:center;width:36px;height:36px;border-radius:10px;background:${book.color};color:#fff;font-weight:800">${it.icon}</span><div><strong>${it.arTitle}</strong><div dir="ltr" style="font-size:.82rem;color:${book.color};font-weight:700">${it.enTitle}</div></div></div><p style="margin:.3rem 0;font-size:.88rem">${it.usage}</p><code dir="ltr" style="display:block;padding:.35rem;background:var(--surface);border-radius:6px;font-size:.8rem">${it.example}</code>`);
      grid.appendChild(box);
    }
    card.appendChild(grid); host.appendChild(card);
  }
  draw(); return root;
}