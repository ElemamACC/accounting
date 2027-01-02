import { safeHtml } from '../safeHtml.js';
import { createSquircleIcon, UI_ICONS, type BadgeTone } from '../components/iconBadges.js';
import { isSectorCasePackage, type SectorCasePackage } from '../../domain/sectorCases.js';
import type { Lang, ProjectPackage } from '../../domain/types.js';
import { formatMoney } from '../../i18n/strings.js';
import { renderCustomsDeclarationForm } from './customsFormView.js';

const ACTS:{id:string;kind:'core'|'sector';path:string;ar:string;en:string;stds:readonly string[];icon:string;tone:BadgeTone}[]=[{id:'service',kind:'core',path:'./content/project-service-01.json',ar:'1. الخدمات',en:'1. Services',stds:['ifrs-15','ifrs-18','ias-1'],icon:UI_ICONS.service,tone:'teal'},{id:'commercial',kind:'core',path:'./content/project-merchandising-01.json',ar:'2. التجارة',en:'2. Merchandising',stds:['ias-2','ifrs-9','ifrs-15'],icon:UI_ICONS.commercial,tone:'sky'},{id:'manufacturing',kind:'core',path:'./content/project-manufacturing-01.json',ar:'3. التصنيع',en:'3. Manufacturing',stds:['ias-2','ias-16','ias-36'],icon:UI_ICONS.manufacturing,tone:'amber'},{id:'construction',kind:'sector',path:'./content/project-construction-01.json',ar:'4. المقاولات',en:'4. Construction',stds:['ifrs-15','ias-37','ias-16'],icon:UI_ICONS.construction,tone:'rose'},{id:'concrete',kind:'sector',path:'./content/project-concrete-01.json',ar:'5. الخرسانة الجاهزة',en:'5. Ready-Mix Concrete',stds:['ias-2','ifrs-15','ias-16'],icon:UI_ICONS.concrete,tone:'slate'},{id:'customs',kind:'sector',path:'./content/project-customs-01.json',ar:'6. التخليص الجمركي',en:'6. Customs Clearance',stds:['ifrs-15','ias-21','ias-7'],icon:UI_ICONS.customs,tone:'indigo'},{id:'restaurant',kind:'sector',path:'./content/project-restaurant-01.json',ar:'7. المطاعم',en:'7. Restaurants',stds:['ias-2','ifrs-15','ifrs-16'],icon:UI_ICONS.restaurants,tone:'rose'},{id:'hotel',kind:'sector',path:'./content/project-hotel-01.json',ar:'8. الفنادق',en:'8. Hotels',stds:['ifrs-15','ias-19','ias-16'],icon:UI_ICONS.hotels,tone:'violet'},{id:'healthcare',kind:'sector',path:'./content/project-healthcare-01.json',ar:'9. المستشفيات',en:'9. Healthcare',stds:['ifrs-15','ifrs-9','ias-2'],icon:UI_ICONS.healthcare,tone:'emerald'},{id:'ecommerce',kind:'core',path:'./content/project-ecommerce-01.json',ar:'10. التجارة الإلكترونية',en:'10. E-Commerce',stds:['ifrs-15','ifrs-9','ias-2'],icon:UI_ICONS.commercial,tone:'sky'},{id:'realestate',kind:'core',path:'./content/project-realestate-01.json',ar:'11. التطوير العقاري',en:'11. Real Estate',stds:['ifrs-15','ias-2','ias-16'],icon:UI_ICONS.construction,tone:'amber'},{id:'agriculture',kind:'core',path:'./content/project-agriculture-01.json',ar:'12. الزراعة IAS 41',en:'12. Agriculture IAS 41',stds:['ias-2','ias-16','ifrs-15'],icon:UI_ICONS.healthcare,tone:'emerald'}];

export function renderSectorCasesView(lang: Lang, onBack: () => void): HTMLElement {
  const ar = lang === 'ar';
  const container = document.createElement('main');
  container.className = 'container';
  let selId: string = ACTS[0]!.id;
  let tab: 'practice' | 'coa' | 'standards' | 'quiz' | 'customs_form' = 'practice';
  let examMode = false;

  const hdr = document.createElement('section');
  hdr.className = 'card';
  hdr.style.cssText = 'display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:.75rem';
  hdr.innerHTML = safeHtml(`<h2 style="margin:0">${ar ? 'غرف العمل المعزولة للأنشطة الـ 12' : 'Isolated Activity Rooms (12 Sectors)'}</h2>`);
  const backBtn = document.createElement('button');
  backBtn.className = 'btn'; backBtn.style.minHeight = '44px';
  backBtn.textContent = ar ? '→ العودة للرئيسية' : '← Back to Home';
  backBtn.onclick = onBack;
  hdr.appendChild(backBtn);

  const actGrid = document.createElement('div');
  actGrid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:.45rem;margin-bottom:1rem';
  const tabBar = document.createElement('div');
  tabBar.style.cssText = 'display:flex;flex-wrap:wrap;gap:.45rem;margin-bottom:1rem';
  const host = document.createElement('div');
  container.append(hdr, actGrid, tabBar, host);

  function drawActButtons(): void {
    actGrid.replaceChildren();
    for (const a of ACTS) {
      const b = document.createElement('button');
      b.className = `btn ${a.id === selId ? 'btn-primary' : ''}`;
      b.style.minHeight = '44px'; b.classList.add("tool-tile-btn");b.append(createSquircleIcon(a.icon,a.tone,28),document.createTextNode(ar?a.ar:a.en));
      b.onclick = () => { selId = a.id; examMode = false; if (tab === 'customs_form' && a.id !== 'customs') tab = 'practice'; drawActButtons(); void drawRoom(); };
      actGrid.appendChild(b);
    }
  }

  async function drawRoom(): Promise<void> {
    tabBar.replaceChildren();
    const act = ACTS.find((a) => a.id === selId)!;
    const allTabs: { id: typeof tab; ar: string; en: string; hide: boolean }[] = [
      { id: 'practice', ar: '1. التدريب والقيود', en: '1. Practice & Entries', hide: false },
      { id: 'coa', ar: '2. دليل الحسابات', en: '2. Chart of Accounts', hide: true },
      { id: 'standards', ar: '3. المعايير المرتبطة', en: '3. Standards', hide: true },
      { id: 'quiz', ar: '4. اختبار النشاط', en: '4. Activity Exam', hide: false }
    ];
    if (act.id === 'customs') allTabs.push({ id: 'customs_form', ar: '5. الإقرار الجمركي', en: '5. Customs Form', hide: true });
    for (const t of allTabs) {
      if (examMode && t.hide) continue;
      const b = document.createElement('button');
      b.className = `btn ${tab === t.id ? 'btn-primary' : ''}`;
      b.style.minHeight = '44px'; b.classList.add("icon-pill-btn");b.append(createSquircleIcon(t.id==="practice"?UI_ICONS.calc:t.id==="coa"?UI_ICONS.tree:t.id==="standards"?UI_ICONS.shield:t.id==="quiz"?UI_ICONS.check:UI_ICONS.summaries,t.id==="practice"?"teal":t.id==="coa"?"emerald":t.id==="standards"?"indigo":t.id==="quiz"?"rose":"amber",24),document.createTextNode(ar?t.ar:t.en));
      b.onclick = () => { tab = t.id; void drawRoom(); };
      tabBar.appendChild(b);
    }

    host.replaceChildren();
    if (tab === 'customs_form' && act.id === 'customs') { host.appendChild(renderCustomsDeclarationForm(lang)); return; }

    const [pkgR, gR, sR] = await Promise.all([fetch(act.path), fetch('./library/sector-guides.json'), fetch('./library/standards.json')]);
    const pkg: unknown = await pkgR.json();
    const guides = (await gR.json()) as { sectors: { id: string; principles: { ar: string; en: string }; entries: { ar: string; en: string }; kpis: { ar: string[]; en: string[] } }[] };
    const stds = (await sR.json()) as { standards: { id: string; standard: string; title: { ar: string; en: string }; fourParts: { objective: { ar: string; en: string } } }[] };
    const g = guides.sectors.find((s) => s.id === act.id);
    const card = document.createElement('section');
    card.className = 'card';

    if (tab === 'practice') {
      if (g) card.innerHTML = safeHtml(`<div class="doc-box"><strong>${ar ? 'القواعد:' : 'Rules:'}</strong> ${g.principles[lang]}<br/><strong>${ar ? 'القيود:' : 'Entries:'}</strong> ${g.entries[lang]}<br/><strong>KPIs:</strong> ${g.kpis[lang].join(' • ')}</div>`);
      if (act.kind === 'core') {
        const cp = pkg as ProjectPackage;
        const btn = document.createElement('button');
        btn.className = 'btn btn-primary'; btn.style.minHeight = '44px';
        btn.textContent = ar ? `▶ ابدأ التدريب العملي التفاعلي الآن (${cp.title[lang]})` : `▶ Start Interactive Practice Now (${cp.title[lang]})`;
        btn.onclick = () => { localStorage.setItem('elemamacc-autostart-practice', act.path); window.dispatchEvent(new HashChangeEvent('hashchange')); };
        card.appendChild(btn);
      } else if (isSectorCasePackage(pkg)) {
        const cycle=document.createElement('button');cycle.className='btn btn-primary';cycle.textContent=ar?'ابدأ الدورة المحاسبية الكاملة':'Start the full accounting cycle';cycle.onclick = ()=>{localStorage.setItem('elemamacc-autostart-practice','./content/project-'+act.id+'-cycle-01.json');window.dispatchEvent(new HashChangeEvent('hashchange'));};card.append(cycle);
        const sp = pkg as SectorCasePackage;
        for (const c of sp.cases) {
          const d = document.createElement('details');
          d.style.cssText = 'border:1px solid var(--border);border-radius:8px;padding:.75rem;margin-bottom:.6rem';
          d.innerHTML = safeHtml(`<summary style="font-weight:700;cursor:pointer">${c.title[lang]}</summary><p>${c.concept[lang]}</p>`);
          for (const e of c.journalEntries ?? []) {
            const tbl = document.createElement('table'); tbl.className = 'journal-table';
            tbl.innerHTML = safeHtml(`<tbody>${e.map((l) => `<tr><td>${l.account}</td><td>${l.side === 'debit' ? formatMoney(l.amount, sp.currency.minorUnit, sp.currency.code, lang) : '—'}</td><td>${l.side === 'credit' ? formatMoney(l.amount, sp.currency.minorUnit, sp.currency.code, lang) : '—'}</td></tr>`).join('')}</tbody>`);
            d.appendChild(tbl);
          }
          card.appendChild(d);
        }
      }
    } else if (tab === 'coa') {
      const list = act.kind === 'core'
        ? (pkg as ProjectPackage).accounts.map((a) => `<tr><td>${a.code}</td><td>${a.name[lang]}</td><td>${a.normalSide}</td></tr>`)
        : [...new Set((pkg as SectorCasePackage).cases.flatMap((c) => (c.journalEntries ?? []).flat().map((l) => l.account)))].map((acc, i) => `<tr><td>${i + 1}</td><td>${acc}</td><td>${ar ? "حسب المعاملة" : "Per entry"}</td></tr>`);
      card.innerHTML = safeHtml(`<table class="journal-table"><thead><tr><th>${ar ? 'الرمز' : 'Code'}</th><th>${ar ? 'الحساب' : 'Account'}</th><th>${ar ? 'الطبيعة' : 'Side'}</th></tr></thead><tbody>${list.join('')}</tbody></table>`);
    } else if (tab === 'standards') {
      card.innerHTML = safeHtml(stds.standards.filter((s) => (act.stds as readonly string[]).includes(s.id)).map((s) => `<div class="doc-box"><strong>${s.standard} — ${s.title[lang]}</strong><p>${s.fourParts.objective[lang]}</p></div>`).join(''));
    } else if (tab === 'quiz') {
      card.innerHTML = safeHtml(`<h3>${ar ? 'التدريب والاختبار التفاعلي للنشاط' : 'Interactive Activity Practice & Exam'}</h3><div class='doc-box'><strong>${ar ? '✅ متطلبات القسم مكتملة في هذه الغرفة:' : '✅ All Section Requirements Included Here:'}</strong> ${ar ? '1) المادة العلمية والقواعد • 2) دليل الحسابات • 3) المعايير الدولية • 4) التطبيق العملي والاختبار.' : '1) Scientific Rules • 2) Chart of Accounts • 3) IFRS/IAS Standards • 4) Hands-on Practice & Exam.'}</div><p>${ar ? 'تُخفى تبويبات الدليل والمعايير والإقرار الجمركي أثناء الاختبار.' : 'COA, Standards, and Customs Form tabs are hidden during Exam Mode.'}</p>`);
      const exBtn = document.createElement('button');
      exBtn.className = `btn ${examMode ? 'btn-danger' : 'btn-primary'}`; exBtn.style.minHeight = '44px';
      exBtn.textContent = examMode ? (ar ? 'إنهاء وضع الاختبار' : 'Exit Exam Mode') : (ar ? 'تفعيل وضع الاختبار' : 'Activate Exam Mode');
      exBtn.onclick = () => { examMode = !examMode; void drawRoom(); };
      card.appendChild(exBtn);
    }
    host.appendChild(card);
  }

  drawActButtons();
  void drawRoom();
  return container;
}

