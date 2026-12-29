import type { Lang } from '../../domain/types.js';

export function openCertificateDialog(lang: Lang, completedCount: number, highestLevel: number): void {
  const ar = lang === 'ar';
  const d = document.createElement('dialog');
  d.className = 'install-dialog';
  d.style.maxWidth = '560px';
  const today = new Date().toISOString().slice(0, 10);
  const certId = `ELM-${Date.now().toString(36).toUpperCase().slice(-6)}`;

  d.innerHTML = `
    <h2 style="margin-top:0;color:var(--primary)">${ar ? '🏅 إصدار شهادة إتمام تدريبية' : '🏅 Issue Training Completion Certificate'}</h2>
    <p style="font-size:0.88rem;color:var(--muted)">${ar ? 'أدخل اسمك كما تود ظهوره في الشهادة القابلة للطباعة أو الحفظ بصيغة PDF:' : 'Enter your name as you want it to appear on the printable PDF certificate:'}</p>
    <label style="display:block;margin:0.75rem 0;">
      <span style="display:block;font-weight:700;margin-bottom:0.3rem;">${ar ? 'الاسم الكامل للمتدرب' : 'Trainee Full Name'}</span>
      <input id="cert-name-input" type="text" placeholder="${ar ? 'مثال: أحمد محمد المنصوري' : 'e.g. Ahmed M. Al-Mansouri'}" style="width:100%;min-height:44px;padding:0.5rem 0.75rem;border:1px solid var(--border);border-radius:10px;" />
    </label>
    <div id="cert-preview" dir="${ar ? 'rtl' : 'ltr'}" style="border:3px double #0f766e;border-radius:14px;padding:1.25rem;background:#f7f6f2;color:#1c1917;text-align:center;margin:0.85rem 0;">
      <div style="font-size:0.78rem;font-weight:700;color:#0f766e;letter-spacing:0.5px;">ELEMAMACC INTERACTIVE ACCOUNTING TRAINER</div>
      <h3 style="margin:0.45rem 0;font-size:1.25rem;color:#134e4a;">${ar ? 'شهادة إتمام تدريب عملي' : 'Certificate of Practical Training Completion'}</h3>
      <p style="margin:0.35rem 0;font-size:0.88rem;">${ar ? 'تشهد منصة ElemamACC بأن المتدرب / المتدربة:' : 'This certifies that:'}</p>
      <div id="cert-preview-name" style="font-size:1.2rem;font-weight:800;color:#0f766e;margin:0.4rem 0;border-bottom:1px dashed #94a3b8;padding-bottom:0.3rem;">${ar ? 'اسم المتدرب' : 'Trainee Name'}</div>
      <p style="margin:0.45rem 0;font-size:0.84rem;line-height:1.5;">${ar ? `قد أتمّ بنجاح التمارين التطبيقية والمحاكاة المحاسبية وفق معايير IFRS 18 (المشاريع المجتازة: ${completedCount} | المستوى التقديري: ${highestLevel}/5).` : `Has successfully completed practical accounting simulations under IFRS 18 (Passed Projects: ${completedCount} | Estimated Level: ${highestLevel}/5).`}</p>
      <div style="display:flex;justify-content:space-between;font-size:0.74rem;color:#57534e;margin-top:0.85rem;padding-top:0.5rem;border-top:1px solid #e6e3dc;">
        <span>${ar ? `التاريخ: ${today}` : `Date: ${today}`}</span>
        <span>ID: ${certId}</span>
      </div>
      <p style="margin:0.45rem 0 0;font-size:0.68rem;color:#78716c;">${ar ? 'شهادة إتمام تدريب ذاتي على المنصة وليست شهادة مهنية معتمدة أو بديلاً عن الخبرة الميدانية.' : 'Self-training completion record; not an accredited professional license.'}</p>
    </div>
  `;

  const input = d.querySelector('#cert-name-input') as HTMLInputElement;
  const previewName = d.querySelector('#cert-preview-name') as HTMLElement;
  input.oninput = () => {
    previewName.textContent = input.value.trim() || (ar ? 'اسم المتدرب' : 'Trainee Name');
  };

  const actions = document.createElement('div');
  actions.style.cssText = 'display:flex;gap:0.5rem;justify-content:flex-end;flex-wrap:wrap;';
  const printBtn = document.createElement('button');
  printBtn.type = 'button'; printBtn.className = 'btn btn-primary'; printBtn.style.minHeight = '44px';
  printBtn.textContent = ar ? '🖨️ طباعة / حفظ PDF' : '🖨️ Print / Save PDF';
  printBtn.onclick = () => {
    const w = window.open('', '_blank', 'width=800,height=600');
    if (!w) return;
    const box = d.querySelector('#cert-preview')!.outerHTML;
    w.document.write(`<html dir="${ar ? 'rtl' : 'ltr'}"><head><title>ElemamACC Certificate</title><style>body{font-family:system-ui,-apple-system,sans-serif;padding:2rem;display:grid;place-items:center;min-height:90vh;margin:0}</style></head><body>${box}<script>window.onload=()=>{window.print();}</script></body></html>`);
    w.document.close();
  };
  const closeBtn = document.createElement('button');
  closeBtn.type = 'button'; closeBtn.className = 'btn'; closeBtn.style.minHeight = '44px';
  closeBtn.textContent = ar ? 'إغلاق' : 'Close';
  closeBtn.onclick = () => d.close();
  actions.append(printBtn, closeBtn);
  d.appendChild(actions);
  document.body.appendChild(d);
  d.addEventListener('close', () => d.remove(), { once: true });
  d.showModal();
}
