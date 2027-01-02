import { safeHtml } from '../safeHtml.js';
import { createEmptyCVProfile, parseCVBackup, serializeCVBackup, type CVProfile } from '../../domain/cv/profile.js';
import { requestCVSuggestion } from '../../services/cloudProxy.js';
import type { Lang } from '../../domain/types.js';
import './cv.css';

const STORAGE_KEY = 'elemamacc-cv-profile-v1';
type PhraseFile = { phrases: { role: string; skills: { ar: string[]; en: string[] } }[] };

export async function renderCVView(lang: Lang): Promise<HTMLElement> {
  const ar = lang === 'ar';
  let savedProfileFailed = false;
  let profile = readProfile(() => { savedProfileFailed = true; });
  const root = document.createElement('section');
  root.className = 'cv-builder';
  const title = document.createElement('h3');
  title.textContent = ar ? 'منشئ السيرة الذاتية — محلي وخاص' : 'CV builder — local and private';
  const note = document.createElement('p');
  note.textContent = ar
    ? 'لا يتطلب حساباً. تُحفظ البيانات على هذا الجهاز فقط. راجع النص المستخرج قبل اعتماده.'
    : 'No account is required. Data stays on this device. Review extracted text before accepting it.';
  const form = document.createElement('form');
  form.className = 'cv-form';
  form.autocomplete = 'off';
  const preview = document.createElement('article');
  preview.className = 'cv-paper'; preview.dir = ar ? 'rtl' : 'ltr';
  preview.setAttribute('aria-label', ar ? 'معاينة السيرة الذاتية بحجم A4' : 'Live A4 CV preview');
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  if (savedProfileFailed) {
    status.textContent = ar
      ? 'تعذر قراءة السيرة المحفوظة؛ ابدأ مسودة جديدة أو استورد نسخة .elemam.'
      : 'The saved CV could not be read; start a new draft or import an .elemam backup.';
  }
  const progressLabel = document.createElement('label');
  progressLabel.textContent = ar ? 'اكتمال المسودة' : 'Draft completion';
  const progress = document.createElement('progress');
  progress.max = 9;
  progress.setAttribute('aria-label', progressLabel.textContent);
  progressLabel.appendChild(progress);
  const fieldInputs = new Map<keyof CVProfile, HTMLInputElement | HTMLTextAreaElement>();
  const fieldConfigs: { key: keyof CVProfile; label: string; multiline?: boolean }[] = [
    { key: 'fullName', label: ar ? 'الاسم الكامل' : 'Full name' },
    { key: 'headline', label: ar ? 'العنوان المهني' : 'Professional headline' },
    { key: 'targetRole', label: ar ? 'المهنة المستهدفة' : 'Target profession' },
    { key: 'email', label: ar ? 'البريد الإلكتروني' : 'Email' },
    { key: 'phone', label: ar ? 'الهاتف' : 'Phone' },
    { key: 'city', label: ar ? 'المدينة' : 'City' },
    { key: 'summary', label: ar ? 'الملخص المهني' : 'Professional summary', multiline: true },
    { key: 'skills', label: ar ? 'المهارات (كل مهارة في سطر)' : 'Skills (one per line)', multiline: true },
    { key: 'experience', label: ar ? 'الخبرة العملية' : 'Experience', multiline: true },
    { key: 'education', label: ar ? 'التعليم' : 'Education', multiline: true }
  ];

  function setProfile(next: CVProfile): void {
    profile = next;
    for (const config of fieldConfigs) {
      const input = fieldInputs.get(config.key);
      if (!input) continue;
      input.value = config.key === 'skills' ? next.skills.join('\n') : String(next[config.key] ?? '');
    }
    renderPreview();
    updateProgress();
    saveProfile();
  }

  function updateProgress(): void {
    const values = [
      profile.fullName, profile.headline, profile.targetRole, profile.email,
      profile.phone, profile.city, profile.summary, profile.skills.join(' '),
      profile.experience || profile.education
    ];
    progress.value = values.filter((value) => value.trim().length > 0).length;
  }

  function readForm(): CVProfile {
    const next = { ...profile };
    for (const config of fieldConfigs) {
      const input = fieldInputs.get(config.key);
      if (!input) continue;
      if (config.key === 'skills') next.skills = input.value.split('\n').map((item) => item.trim()).filter(Boolean).slice(0, 40);
      else next[config.key] = input.value.slice(0, 5000) as never;
    }
    return next;
  }

  function saveProfile(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
      status.textContent = ar ? 'حُفظت التغييرات على هذا الجهاز.' : 'Changes saved on this device.';
    } catch {
      status.textContent = ar ? 'تعذر الحفظ المحلي؛ نزّل نسخة احتياطية.' : 'Local save failed; download a backup.';
    }
  }

  function renderPreview(): void {
    preview.replaceChildren();
    addPreviewText(profile.fullName || (ar ? 'اسمك' : 'Your name'), 'h1');
    addPreviewText(profile.headline || profile.targetRole, 'h2');
    addPreviewText([profile.email, profile.phone, profile.city].filter(Boolean).join(' • '), 'p');
    addSection(ar ? 'نبذة' : 'Profile', profile.summary);
    addSection(ar ? 'المهارات' : 'Skills', profile.skills.join(' • '));
    addSection(ar ? 'الخبرة العملية' : 'Experience', profile.experience);
    addSection(ar ? 'التعليم' : 'Education', profile.education);
  }

  function addSection(label: string, value: string): void {
    if (!value) return;
    const heading = document.createElement('h3');
    heading.textContent = label;
    const text = document.createElement('p');
    text.textContent = value;
    preview.append(heading, text);
  }

  function addPreviewText(value: string, tag: 'h1' | 'h2' | 'p'): void {
    if (!value) return;
    const element = document.createElement(tag);
    element.textContent = value;
    preview.appendChild(element);
  }

  for (const config of fieldConfigs) {
    const label = document.createElement('label');
    label.textContent = config.label;
    const input = config.multiline ? document.createElement('textarea') : document.createElement('input');
    input.value = config.key === 'skills' ? profile.skills.join('\n') : String(profile[config.key] ?? '');
    input.name = config.key;
    input.maxLength = config.key === 'skills' ? 5000 : 5000;
    input.addEventListener('input', () => {
      profile = readForm();
      renderPreview();
      updateProgress();
      saveProfile();
      updateProgress();
      if (config.key === 'targetRole') renderPhraseSuggestions();
    });
    fieldInputs.set(config.key, input);
    label.appendChild(input);
    form.appendChild(label);
  }

  const actions = document.createElement('div');
  actions.className = 'cv-actions';
  actions.append(
    actionButton(ar ? 'نسخ احتياطي .elemam' : 'Backup .elemam', exportElemam),
    actionButton(ar ? 'استيراد ملف محلي' : 'Import local file', () => importFile.click()),
    actionButton(ar ? 'تنزيل Word (.doc)' : 'Download Word (.doc)', exportWord),
    actionButton(ar ? 'طباعة / حفظ PDF' : 'Print / Save PDF', () => {document.body.dataset.printTarget='cv';window.addEventListener('afterprint',()=>delete document.body.dataset.printTarget,{once:true});window.print();}), actionButton(ar ? '✨ تعبئة نموذج محاسب جاهز' : '✨ Fill Sample Accountant CV', () => setProfile({ schemaVersion: 1, fullName: ar ? 'أحمد محمد الصادق' : 'Ahmed M. Al-Sadiq', headline: ar ? 'محاسب مالي عام | معايير IFRS 18 وأنظمة ERP' : 'General Financial Accountant | IFRS 18 & ERP', targetRole: ar ? 'محاسب مالي' : 'Financial Accountant', email: 'accountant@example.com', phone: '+218 91 000 0000', city: ar ? 'طرابلس / مصراتة - ليبيا' : 'Tripoli / Misrata - Libya', summary: ar ? 'محاسب مالي متمرس في إعداد القيود اليومية، التسويات الجردية والبنكية، وإعداد القوائم المالية وفق معايير IFRS 18 و IAS 7، مع إتقان Excel المتقدم وأنظمة ERP.' : 'Financial accountant experienced in journal entries, bank & inventory reconciliations, and IFRS 18 / IAS 7 financial statements with advanced Excel and ERP.', skills: ar ? ['إعداد القوائم المالية وفق IFRS 18', 'التسويات البنكية والجرد المستمر', 'تحليل البيانات المالية و Excel المتقدم', 'أنظمة ERP والضرائب والزكاة', 'الأرشفة المحاسبية الرقمية'] : ['IFRS 18 Financial Reporting', 'Bank & Inventory Reconciliation', 'Advanced Excel & Financial Analysis', 'ERP, Tax & Zakat Compliance', 'Digital Accounting Archive'], experience: ar ? 'محاسب مالي — شركة الأفق للخدمات (2023 - 2026): إدارة دورة المبيعات والمشتريات، إعداد ميزان المراجعة الشهري، وتقارير التدفقات النقدية.' : 'Financial Accountant — Al-Ofoq Services (2023 - 2026): Managed AR/AP cycles, monthly trial balance, and cash flow reports.', education: ar ? 'بكالوريوس محاسبة — كلية الاقتصاد والعلوم السياسية' : 'B.Sc. in Accounting — Faculty of Economics' }))
  );
  const importFile = document.createElement('input');
  importFile.type = 'file';
  importFile.accept = '.elemam,.pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  importFile.hidden = true;
  importFile.onchange = () => void handleImport();
  const extracted = document.createElement('textarea');
  extracted.className = 'cv-extracted-text';
  extracted.hidden = true;
  extracted.setAttribute('aria-label', ar ? 'راجع النص المستخرج قبل استخدامه' : 'Review extracted text before use');
  const acceptExtracted = actionButton(
    ar ? 'استخدام النص بعد المراجعة كملخص' : 'Use reviewed text as summary',
    () => {
      profile.summary = extracted.value;
      const summaryInput = fieldInputs.get('summary');
      if (summaryInput) summaryInput.value = extracted.value;
      extracted.hidden = true;
      acceptExtracted.hidden = true;
      profile = readForm();
      renderPreview();
      saveProfile();
    }
  );
  acceptExtracted.hidden = true;

  const aiArea = document.createElement('section');
  aiArea.className = 'cv-ai-area';
  const consent = document.createElement('input');
  consent.type = 'checkbox';
  const consentLabel = document.createElement('label');
  consentLabel.append(consent, document.createTextNode(ar
    ? ' أؤكد إزالة البيانات الحساسة وأوافق صراحة على إرسال النص المحدد إلى وسيط الموقع.'
    : ' I confirm sensitive details are removed and explicitly consent to send selected text to the site proxy.'));
  const aiButton = actionButton(ar ? 'اقتراح صياغة' : 'Suggest wording', () => void suggestWording());
  aiButton.disabled = true;
  const aiStatus = document.createElement('p');
  aiStatus.setAttribute('role', 'status');
  let proxyUrl = '';
  consent.onchange = () => { aiButton.disabled = !consent.checked || !proxyUrl; };
  aiArea.append(consentLabel, aiButton, aiStatus);
  void fetch('./config.json')
    .then((response) => response.ok ? response.json() as Promise<{ integrations?: { aiProxyUrl?: string } }> : Promise.reject())
    .then((config) => { proxyUrl = config.integrations?.aiProxyUrl ?? ''; aiButton.disabled = !proxyUrl || !consent.checked; })
    .catch(() => { aiStatus.textContent = ar ? 'الوسيط السحابي غير مهيأ؛ جميع وظائف السيرة المحلية متاحة.' : 'Cloud proxy is not configured; local CV features remain available.'; });

  const phraseSuggestions = document.createElement('section');
  phraseSuggestions.className = 'cv-phrase-suggestions';
  const phraseTitle = document.createElement('h4');
  phraseTitle.textContent = ar ? 'اقتراحات مهارات محلية' : 'Local skill suggestions';
  const phraseList = document.createElement('ul');
  phraseSuggestions.append(phraseTitle, phraseList);
  let phraseData: PhraseFile | null = null;
  function renderPhraseSuggestions(): void {
    phraseList.replaceChildren();
    const role = profile.targetRole.toLocaleLowerCase();
    const roleWords: Record<string, string[]> = {
      accounting: ['accounting', 'accountant', 'محاسب', 'محاسبة', 'مالية'],
      healthcare: ['health', 'nurse', 'doctor', 'ممرض', 'طبيب', 'صحي'],
      engineering: ['engineering', 'engineer', 'مهندس', 'هندسة'],
      education: ['education', 'teacher', 'معلم', 'تعليم'],
      operations: ['operations', 'operation', 'عمليات', 'تشغيل']
    };
    const match = phraseData?.phrases.find((item) =>
      (roleWords[item.role] ?? [item.role]).some((word) => role.includes(word))
    ) ?? phraseData?.phrases.find((item) => item.role === 'general');
    for (const skill of match?.skills[lang] ?? []) {
      const li = document.createElement('li');
      const addSkill = document.createElement('button');
      addSkill.type = 'button';
      addSkill.className = 'btn';
      addSkill.textContent = `${ar ? 'إضافة' : 'Add'}: ${skill}`;
      addSkill.onclick = () => {
        profile.skills = [...new Set([...profile.skills, skill])].slice(0, 40);
        const skillsInput = fieldInputs.get('skills');
        if (skillsInput) skillsInput.value = profile.skills.join('\n');
        renderPreview();
        updateProgress();
        saveProfile();
      };
      li.appendChild(addSkill);
      phraseList.appendChild(li);
    }
  }
  void fetch('./library/cv-phrases.json')
    .then((response) => response.ok ? response.json() as Promise<PhraseFile> : Promise.reject())
    .then((phrases) => {
      phraseData = phrases;
      renderPhraseSuggestions();
    })
    .catch(() => {
      const unavailable = document.createElement('p');
      unavailable.textContent = ar ? 'تعذر تحميل الاقتراحات المحلية.' : 'Local suggestions are unavailable.';
      phraseSuggestions.appendChild(unavailable);
    });

  const proxyPolicy = document.createElement('p');
  proxyPolicy.textContent = ar
    ? 'الوسيط معطل افتراضياً. عند تهيئته يجب أن يفرض الخادم حداً أقصاه 5 طلبات يومياً؛ يضيف المتصفح حداً محلياً إضافياً.'
    : 'The proxy is disabled by default. When configured, its server must enforce at most 5 requests per day; the browser adds a separate local limit.';
  aiArea.prepend(proxyPolicy);
  const howToCv = document.createElement('div'); howToCv.className = 'feedback-box'; howToCv.innerHTML = safeHtml(ar ? '<strong>🧭 كيف تبدأ في السيرة الذاتية:</strong> ① اضغط (✨ تعبئة نموذج محاسب جاهز) أو املأ بياناتك مباشرة • ② أضف مهاراتك المحاسبية من الاقتراحات الجاهزة • ③ احفظ نسختك بصيغة Word أو PDF.' : '<strong>🧭 How to Start:</strong> ① Click (Fill Sample Accountant CV) or enter your details • ② Add accounting skills • ③ Export as Word or PDF.'); root.append(title, note, howToCv, progressLabel, actions, importFile, status, extracted, acceptExtracted, aiArea, phraseSuggestions);
  const layout = document.createElement('div');
  layout.className = 'cv-builder-layout';
  layout.append(form, preview);
  root.appendChild(layout);
  renderPreview();
  return root;

  async function handleImport(): Promise<void> {
    const file = importFile.files?.[0];
    if (!file) return;
    try {
      if (file.size > 5_000_000) throw new Error('The selected file is too large.');
      if (file.name.toLowerCase().endsWith('.elemam')) {
        const data: unknown = JSON.parse(await file.text());
        setProfile(parseCVBackup(data));
      } else {
        const text = file.name.toLowerCase().endsWith('.docx')
          ? await extractDocxText(await file.arrayBuffer())
          : await extractPdfText(await file.arrayBuffer());
        extracted.value = text;
        extracted.hidden = false;
        acceptExtracted.hidden = false;
        status.textContent = ar
          ? 'راجع النص المستخرج؛ قد يختل ترتيب العربية في PDF. الملفات الممسوحة ضوئياً غير مدعومة.'
          : 'Review extracted text; Arabic order may be imperfect in PDF. Scanned files are not supported.';
      }
    } catch {
      status.textContent = ar
        ? 'تعذر قراءة الملف محلياً. جرّب ملفاً نصياً غير ممسوح أو نسخة .elemam.'
        : 'The file could not be read locally. Try a selectable-text file or an .elemam backup.';
    }
  }

  function exportElemam(): void {
    download(serializeCVBackup(readForm()), 'elemamacc-cv.elemam', 'application/octet-stream');
  }

  function exportWord(): void {
    const safeText = (value: string) => value.replace(/[&<>"']/g, (char) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[char] ?? char);
    const html = `<!doctype html><html dir="${ar ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><title>${safeText(profile.fullName)}</title></head><body><h1>${safeText(profile.fullName)}</h1><h2>${safeText(profile.headline || profile.targetRole)}</h2><p>${safeText([profile.email, profile.phone, profile.city].filter(Boolean).join(' • '))}</p><h3>${ar ? 'نبذة' : 'Profile'}</h3><p>${safeText(profile.summary)}</p><h3>${ar ? 'المهارات' : 'Skills'}</h3><p>${safeText(profile.skills.join(' • '))}</p><h3>${ar ? 'الخبرة' : 'Experience'}</h3><p>${safeText(profile.experience)}</p><h3>${ar ? 'التعليم' : 'Education'}</h3><p>${safeText(profile.education)}</p></body></html>`;
    download(html, 'elemamacc-cv.doc', 'application/msword;charset=utf-8');
  }

  async function suggestWording(): Promise<void> {
    aiButton.disabled = true;
    try {
      const result = await requestCVSuggestion(proxyUrl, profile.summary, consent.checked);
      aiStatus.textContent = result.suggestion;
    } catch {
      aiStatus.textContent = ar
        ? 'تعذر الحصول على اقتراح. تحقق من الإعداد والاتصال والموافقة.'
        : 'Suggestion unavailable. Check configuration, connection, and consent.';
    } finally {
      aiButton.disabled = !proxyUrl || !consent.checked;
    }
  }

  function actionButton(label: string, action: () => void): HTMLButtonElement {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn';
    button.textContent = label;
    button.onclick = action;
    return button;
  }
}

function readProfile(onFailure: () => void): CVProfile {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? parseCVBackup(JSON.parse(saved) as unknown) : createEmptyCVProfile();
  } catch {
    onFailure();
    return createEmptyCVProfile();
  }
}

function download(content: string, filename: string, type: string): void {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

async function extractDocxText(buffer: ArrayBuffer): Promise<string> {
  const bytes = new Uint8Array(buffer);
  if (bytes.length > 5_000_000) throw new Error('File too large.');
  const view = new DataView(buffer);
  let end = -1;
  for (let offset = Math.max(0, bytes.length - 65_557); offset <= bytes.length - 22; offset++) {
    if (view.getUint32(offset, true) === 0x06054b50) end = offset;
  }
  if (end < 0) throw new Error('Invalid document archive.');
  const entries = view.getUint16(end + 10, true);
  const directoryOffset = view.getUint32(end + 16, true);
  let cursor = directoryOffset;
  for (let index = 0; index < entries; index++) {
    if (view.getUint32(cursor, true) !== 0x02014b50) throw new Error('Invalid document archive.');
    const method = view.getUint16(cursor + 10, true);
    const compressedSize = view.getUint32(cursor + 20, true);
    const uncompressedSize = view.getUint32(cursor + 24, true);
    const nameLength = view.getUint16(cursor + 28, true);
    const extraLength = view.getUint16(cursor + 30, true);
    const commentLength = view.getUint16(cursor + 32, true);
    const localOffset = view.getUint32(cursor + 42, true);
    const name = new TextDecoder().decode(bytes.slice(cursor + 46, cursor + 46 + nameLength));
    if (name === 'word/document.xml') {
      if (uncompressedSize > 10_000_000 || view.getUint32(localOffset, true) !== 0x04034b50) {
        throw new Error('Invalid document entry.');
      }
      const dataOffset = localOffset + 30 + view.getUint16(localOffset + 26, true) + view.getUint16(localOffset + 28, true);
      const compressed = bytes.slice(dataOffset, dataOffset + compressedSize);
      let xmlBytes = compressed;
      if (method === 8) {
        const stream = new Blob([compressed]).stream().pipeThrough(
          new DecompressionStream('deflate-raw' as CompressionFormat)
        );
        xmlBytes = new Uint8Array(await new Response(stream).arrayBuffer());
      } else if (method !== 0) {
        throw new Error('Unsupported document compression.');
      }
      const xml = new DOMParser().parseFromString(new TextDecoder().decode(xmlBytes), 'application/xml');
      return Array.from(xml.getElementsByTagNameNS('*', 't')).map((node) => node.textContent ?? '').join(' ').trim();
    }
    cursor += 46 + nameLength + extraLength + commentLength;
  }
  throw new Error('Document text not found.');
}

async function extractPdfText(buffer: ArrayBuffer): Promise<string> {
  if (buffer.byteLength > 5_000_000) throw new Error('File too large.');
  const raw = new TextDecoder('latin1').decode(buffer);
  const strings: string[] = [];
  for (const match of raw.matchAll(/\(((?:\\.|[^\\)])*)\)\s*Tj/g)) {
    strings.push(decodePdfLiteral(match[1] ?? ''));
  }
  for (const match of raw.matchAll(/\[((?:.|\n)*?)\]\s*TJ/g)) {
    for (const part of (match[1] ?? '').matchAll(/\(((?:\\.|[^\\)])*)\)/g)) {
      strings.push(decodePdfLiteral(part[1] ?? ''));
    }
  }
  const text = strings.join(' ').replace(/\s+/g, ' ').trim();
  if (!text) throw new Error('No selectable text found.');
  return text;
}

function decodePdfLiteral(value: string): string {
  return value
    .replace(/\\([nrtbf()\\])/g, (_match, escaped: string) => ({
      n: '\n', r: '\r', t: '\t', b: '\b', f: '\f', '(': '(', ')': ')', '\\': '\\'
    })[escaped] ?? escaped)
    .replace(/\\([0-7]{1,3})/g, (_match, octal: string) => String.fromCharCode(parseInt(octal, 8)));
}
