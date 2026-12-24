import { renderReferenceView } from './referenceView.js';
import type {
  AccountClass,
  AttemptMode,
  AttemptRecord,
  DocumentResponse,
  JournalLine,
  JournalResponse,
  Lang,
  ProficiencyLevel,
  ProjectPackage,
  RejectReasonCode,
  SetupAccountClassification,
  SetupResponse,
  Side,
  StepAnswer,
  StepDef,
  UserSettings
} from '../domain/types.js';
import { validateProjectPackage } from '../domain/schemas.js';
import {
  RUBRIC_VERSION,
  classifyProficiency,
  computeWeightedAttemptScore,
  gradeDocumentStep,
  gradeJournalStep,
  gradeSetupStep,
  isBalanced
} from '../domain/engine.js';
import {
  exportBackup,
  getSettings,
  importBackup,
  listAttempts,
  saveAttempt,
  saveSettings
} from '../storage/db.js';
import { formatMoney, pickText, t } from '../i18n/strings.js';

interface DraftLine {
  account: string;
  side: Side;
  amountMajor: string;
}

interface AppState {
  loading: boolean;
  error: string | null;
  settings: UserSettings;
  project: ProjectPackage | null;
  attempts: AttemptRecord[];
  activeAttempt: AttemptRecord | null;
  currentStepIndex: number;
  draftLines: DraftLine[];
  docDecision: 'accept' | 'reject';
  docReasons: Set<RejectReasonCode>;
  setupDraft: Map<string, { class: AccountClass | null; normalSide: Side | null }>;
  showReference: boolean;
  lastFeedback: {
    score: number;
    passed: boolean;
    message: string;
    why: string;
  } | null;
}

const state: AppState = {
  loading: true,
  error: null,
  settings: { lang: 'ar', displayCurrency: 'LYD', decimalPlaces: 3 },
  project: null,
  attempts: [],
  activeAttempt: null,
  currentStepIndex: 0,
  draftLines: [],
  docDecision: 'accept',
  docReasons: new Set(),
  setupDraft: new Map(),
  showReference: false,
  lastFeedback: null
};

function makeEmptyLines(defaultAcc = ''): DraftLine[] {
  return [
    { account: defaultAcc, side: 'debit', amountMajor: '' },
    { account: defaultAcc, side: 'credit', amountMajor: '' }
  ];
}

function getActiveSteps(): StepDef[] {
  if (!state.project) return [];
  if (state.activeAttempt && state.activeAttempt.projectVersion === '1.0.0') {
    const legacy = state.project.steps.filter(
      (s) => s.stage !== 'setup' && s.stage !== 'document'
    );
    return legacy.length > 0 ? legacy : state.project.steps;
  }
  return state.project.steps;
}

function resetStepInputs(): void {
  const firstAcc = state.project?.accounts[0]?.code ?? '';
  state.draftLines = makeEmptyLines(firstAcc);
  state.docDecision = 'accept';
  state.docReasons = new Set();
  state.setupDraft = new Map();
  if (state.project) {
    for (const acc of state.project.accounts) {
      state.setupDraft.set(acc.code, { class: null, normalSide: null });
    }
  }
  state.lastFeedback = null;
}

function getStageLabel(stage: StepDef['stage'], lang: Lang): string {
  switch (stage) {
    case 'setup':
      return t('stageSetup', lang);
    case 'document':
      return t('stageDocument', lang);
    case 'adjustment':
      return t('stageAdjustment', lang);
    case 'statements':
      return t('stageStatements', lang);
    default:
      return t('stageJournal', lang);
  }
}

function getLevelLabel(score: number, lang: Lang): string {
  const level: ProficiencyLevel = classifyProficiency(score);
  const labels: Record<ProficiencyLevel, { ar: string; en: string }> = {
    beginner: { ar: 'مبتدئ', en: 'Beginner' },
    intermediate: { ar: 'متوسط', en: 'Intermediate' },
    good: { ar: 'جيد', en: 'Good' },
    very_good: { ar: 'جيد جداً', en: 'Very Good' },
    excellent: { ar: 'ممتاز', en: 'Excellent' }
  };
  return labels[level][lang];
}

function applyDirection(lang: Lang): void {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
}

async function startAttempt(mode: AttemptMode): Promise<void> {
  if (!state.project) return;
  const now = new Date().toISOString();
  const attempt: AttemptRecord = {
    schemaVersion: 1,
    attemptId: `att-${Date.now()}`,
    projectId: state.project.id,
    projectVersion: state.project.version,
    rubricVersion: RUBRIC_VERSION,
    mode,
    status: 'in_progress',
    startedAt: now,
    updatedAt: now,
    answers: [],
    finalScore: null
  };
  await saveAttempt(attempt);
  state.attempts = await listAttempts(state.project.id);
  state.activeAttempt = attempt;
  state.currentStepIndex = 0;
  resetStepInputs();
  render();
}

function resumeAttempt(attempt: AttemptRecord): void {
  if (!state.project) return;
  state.activeAttempt = attempt;
  const steps = getActiveSteps();
  const answeredIds = new Set(attempt.answers.map((a) => a.stepId));
  const nextIdx = steps.findIndex((s) => !answeredIds.has(s.id));
  state.currentStepIndex = nextIdx === -1 ? steps.length : nextIdx;
  resetStepInputs();
  render();
}

async function handleSubmitStep(): Promise<void> {
  if (!state.project || !state.activeAttempt) return;
  const steps = getActiveSteps();
  const step = steps[state.currentStepIndex];
  if (!step) return;

  const lang = state.settings.lang;
  const minorFactor = 10 ** state.project.currency.minorUnit;

  let answer: StepAnswer;
  const whyText = pickText(step.why, lang);

  if (step.stage === 'setup') {
    const classifications: SetupAccountClassification[] = [];
    for (const acc of state.project.accounts) {
      const entry = state.setupDraft.get(acc.code);
      if (!entry || !entry.class || !entry.normalSide) {
        state.lastFeedback = {
          score: 0,
          passed: false,
          message:
            lang === 'ar'
              ? 'يرجى تحديد المجموعة المحاسبية والطبيعة (مدين/دائن) لجميع الحسابات قبل الاعتماد.'
              : 'Please select both the accounting group and normal side for every account before submitting.',
          why: whyText
        };
        render();
        return;
      }
      classifications.push({
        code: acc.code,
        class: entry.class,
        normalSide: entry.normalSide
      });
    }

    const response: SetupResponse = {
      kind: 'setup',
      classifications
    };
    const evalRes = gradeSetupStep(state.project.accounts, response);
    const prevTries = state.activeAttempt.answers.filter((a) => a.stepId === step.id).length;

    answer = {
      stepId: step.id,
      tryNo: prevTries + 1,
      response,
      score: evalRes.score
    };

    state.lastFeedback = {
      score: evalRes.score,
      passed: evalRes.score === 100,
      message:
        evalRes.score === 100
          ? lang === 'ar'
            ? 'تصنيف دليل الحسابات وطبيعتها صحيح 100%!'
            : '100% Correct chart of accounts classification!'
          : lang === 'ar'
            ? `الدرجة: ${evalRes.score}/100 — تم تسجيل تصنيفك ولن يؤثر على خطوات القيود اللاحقة.`
            : `Score: ${evalRes.score}/100 — Classification recorded; subsequent journal steps remain unaffected.`,
      why: whyText
    };
  } else if (step.stage === 'document' && step.documentId) {
    const doc = state.project.documents.find((d) => d.id === step.documentId);
    if (!doc) return;
    const reasons = Array.from(state.docReasons);
    const response: DocumentResponse = {
      kind: 'document',
      decision: state.docDecision,
      reasons
    };
    const evalRes = gradeDocumentStep(doc, response);
    const prevTries = state.activeAttempt.answers.filter((a) => a.stepId === step.id).length;

    answer = {
      stepId: step.id,
      tryNo: prevTries + 1,
      response,
      score: evalRes.score
    };

    const details = evalRes.feedback
      .map((f) => f.detail ?? f.code)
      .filter(Boolean)
      .join(' • ');

    state.lastFeedback = {
      score: evalRes.score,
      passed: evalRes.score === 100,
      message:
        evalRes.score === 100
          ? lang === 'ar'
            ? 'قرار سليم ومطابق للرقابة المستندية!'
            : 'Correct document control decision!'
          : details ||
            (lang === 'ar'
              ? `الدرجة: ${evalRes.score}/100 — راجع شروط اعتماد المستند.`
              : `Score: ${evalRes.score}/100 — Review document validity checks.`),
      why: whyText
    };
  } else {
    const parsedLines: JournalLine[] = [];
    for (const line of state.draftLines) {
      const val = parseFloat(line.amountMajor);
      if (line.account && Number.isFinite(val) && val > 0) {
        parsedLines.push({
          account: line.account,
          side: line.side,
          amount: Math.round(val * minorFactor)
        });
      }
    }

    if (!isBalanced(parsedLines)) {
      state.lastFeedback = {
        score: 0,
        passed: false,
        message:
          lang === 'ar'
            ? 'لا يمكن اعتماد قيد غير متوازن أو فارغ — يجب أن يتساوى إجمالي المدين مع إجمالي الدائن.'
            : 'Cannot submit an empty or unbalanced entry — Total Debit must equal Total Credit.',
        why: whyText
      };
      render();
      return;
    }

    const response: JournalResponse = {
      kind: 'journal',
      lines: parsedLines
    };
    const evalRes = gradeJournalStep(step, response);
    const prevTries = state.activeAttempt.answers.filter((a) => a.stepId === step.id).length;

    answer = {
      stepId: step.id,
      tryNo: prevTries + 1,
      response,
      score: evalRes.score
    };

    const details = evalRes.feedback
      .map((f) => f.detail ?? f.code)
      .filter(Boolean)
      .join(' • ');

    state.lastFeedback = {
      score: evalRes.score,
      passed: evalRes.score === 100,
      message:
        evalRes.score === 100
          ? lang === 'ar'
            ? 'قيد محاسبي صحيح ومتوازن 100%!'
            : '100% Correct and balanced journal entry!'
          : details ||
            (lang === 'ar'
              ? `الدرجة: ${evalRes.score}/100 — راجع أطراف القيد والمبالغ.`
              : `Score: ${evalRes.score}/100 — Review accounts, sides, and amounts.`),
      why: whyText
    };
  }

  const existingForStep = state.activeAttempt.answers.find((a) => a.stepId === step.id);
  const filtered = state.activeAttempt.answers.filter((a) => a.stepId !== step.id);
  if (state.activeAttempt.mode === 'exam' && existingForStep) {
    filtered.push(existingForStep);
  } else {
    filtered.push(answer);
  }
  state.activeAttempt.answers = filtered;
  state.activeAttempt.updatedAt = new Date().toISOString();

  if (filtered.length >= steps.length) {
    state.activeAttempt.status = 'completed';
    state.activeAttempt.finalScore = computeWeightedAttemptScore(steps, filtered);
  }

  await saveAttempt(state.activeAttempt);
  state.attempts = await listAttempts(state.project.id);
  render();
}

function goNextStep(): void {
  const steps = getActiveSteps();
  if (state.currentStepIndex < steps.length - 1) {
    state.currentStepIndex++;
    resetStepInputs();
  } else {
    state.currentStepIndex = steps.length;
  }
  render();
}

async function handleExport(): Promise<void> {
  const pkg = await exportBackup();
  const blob = new Blob([JSON.stringify(pkg, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `accounting-trainer-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

function handleImportClick(): void {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'application/json';
  input.onchange = async () => {
    const file = input.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      await importBackup(parsed, 'merge');
      state.settings = await getSettings();
      applyDirection(state.settings.lang);
      if (state.project) {
        state.attempts = await listAttempts(state.project.id);
      }
      render();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Import failed');
    }
  };
  input.click();
}

function renderHeader(lang: Lang): HTMLElement {
  const header = document.createElement('header');
  header.className = 'app-header';

  const brand = document.createElement('div');
  brand.className = 'brand';
  brand.innerHTML = `<h1>${t('appName', lang)}</h1><p>${t('tagline', lang)}</p>`;

  const actions = document.createElement('div');
  actions.className = 'header-actions';

  const learnBtn = document.createElement('button');
  learnBtn.className = `btn ${state.showReference ? 'btn-primary' : ''}`;
  learnBtn.setAttribute('data-tab', 'learn');
  learnBtn.textContent = lang === 'ar' ? 'تعلّم (المرجع)' : 'Learn (Reference)';
  learnBtn.onclick = () => {
    state.showReference = !state.showReference;
    if (state.showReference) state.activeAttempt = null;
    render();
  };
  actions.appendChild(learnBtn);

  if (state.activeAttempt || state.showReference) {
    const homeBtn = document.createElement('button');
    homeBtn.className = 'btn';
    homeBtn.textContent = lang === 'ar' ? 'الرئيسية' : 'Home';
    homeBtn.onclick = () => {
      state.activeAttempt = null;
      state.showReference = false;
      render();
    };
    actions.appendChild(homeBtn);
  }

  const exportBtn = document.createElement('button');
  exportBtn.className = 'btn';
  exportBtn.textContent = t('exportBackup', lang);
  exportBtn.onclick = () => void handleExport();

  const importBtn = document.createElement('button');
  importBtn.className = 'btn';
  importBtn.textContent = t('importBackup', lang);
  importBtn.onclick = () => handleImportClick();

  const langBtn = document.createElement('button');
  langBtn.id = 'btn-toggle-lang';
  langBtn.className = 'btn';
  langBtn.textContent = t('languageToggle', lang);
  langBtn.onclick = async () => {
    state.settings.lang = lang === 'ar' ? 'en' : 'ar';
    applyDirection(state.settings.lang);
    await saveSettings(state.settings);
    render();
  };

  actions.append(exportBtn, importBtn, langBtn);
  header.append(brand, actions);
  return header;
}

function renderDashboard(lang: Lang): HTMLElement {
  const container = document.createElement('div');
  container.className = 'container';

  if (!state.project) return container;

  const card = document.createElement('div');
  card.className = 'card';
  card.innerHTML = `
    <span class="badge badge-info">${state.project.type.toUpperCase()} • v${state.project.version} • ${state.project.currency.code}</span>
    <h2 style="margin: 0.6rem 0 0.3rem;">${pickText(state.project.title, lang)}</h2>
    <p style="color: var(--muted); margin-top: 0;">
      ${lang === 'ar' ? 'الفترة المالية:' : 'Fiscal Period:'} ${state.project.period.start} → ${state.project.period.end}
      (${state.project.steps.length} ${lang === 'ar' ? 'خطوات تطبيقية' : 'steps'})
    </p>
  `;

  const btnRow = document.createElement('div');
  btnRow.style.display = 'flex';
  btnRow.style.flexWrap = 'wrap';
  btnRow.style.gap = '0.75rem';
  btnRow.style.marginTop = '1rem';

  const practiceBtn = document.createElement('button');
  practiceBtn.className = 'btn btn-primary';
  practiceBtn.textContent = `${t('startNewAttempt', lang)} (${t('modePractice', lang)})`;
  practiceBtn.onclick = () => void startAttempt('practice');

  const examBtn = document.createElement('button');
  examBtn.className = 'btn';
  examBtn.textContent = `${t('startNewAttempt', lang)} (${t('modeExam', lang)})`;
  examBtn.onclick = () => void startAttempt('exam');

  btnRow.append(practiceBtn, examBtn);
  card.appendChild(btnRow);
  container.appendChild(card);

  if (state.attempts.length > 0) {
    const historyCard = document.createElement('div');
    historyCard.className = 'card';
    const title = document.createElement('h3');
    title.style.marginTop = '0';
    title.textContent = lang === 'ar' ? 'سجل المحاولات السابقة' : 'Previous Attempts';
    historyCard.appendChild(title);

    for (const att of state.attempts) {
      const row = document.createElement('div');
      row.style.display = 'flex';
      row.style.justifyContent = 'space-between';
      row.style.alignItems = 'center';
      row.style.padding = '0.75rem 0';
      row.style.borderBottom = '1px solid var(--border)';

      const info = document.createElement('div');
      const modeName = att.mode === 'practice' ? t('modePractice', lang) : t('modeExam', lang);
      const totalForVersion =
        att.projectVersion === '1.0.0'
          ? state.project.steps.filter((s) => s.stage !== 'setup' && s.stage !== 'document').length
          : state.project.steps.length;
      const scoreBadge =
        att.finalScore !== null
          ? `<span class="badge badge-success">${att.finalScore}% (${getLevelLabel(att.finalScore, lang)})</span>`
          : `<span class="badge badge-info">${att.answers.length}/${totalForVersion}</span>`;

      info.innerHTML = `<strong>${modeName}</strong> <small style="color:var(--muted)">(v${att.projectVersion})</small> • <small style="color:var(--muted)">${att.updatedAt.slice(0, 16).replace('T', ' ')}</small> ${scoreBadge}`;

      const actBtn = document.createElement('button');
      actBtn.className = 'btn';
      actBtn.textContent =
        att.status === 'in_progress'
          ? t('resumeAttempt', lang)
          : lang === 'ar'
            ? 'مراجعة'
            : 'Review';
      actBtn.onclick = () => resumeAttempt(att);

      row.append(info, actBtn);
      historyCard.appendChild(row);
    }

    container.appendChild(historyCard);
  }

  return container;
}

function renderSummary(lang: Lang): HTMLElement {
  const container = document.createElement('div');
  container.className = 'container';
  if (!state.project || !state.activeAttempt) return container;

  const steps = getActiveSteps();
  const finalScore =
    state.activeAttempt.finalScore ??
    computeWeightedAttemptScore(steps, state.activeAttempt.answers);

  const card = document.createElement('div');
  card.className = 'card';
  card.innerHTML = `
    <span class="badge badge-success">${lang === 'ar' ? 'اكتمل المشروع!' : 'Project Completed!'}</span>
    <h2 style="margin: 0.6rem 0;">${t('scoreLabel', lang)}: ${finalScore}% — ${getLevelLabel(finalScore, lang)}</h2>
    <p style="color: var(--muted);">${pickText(state.project.title, lang)}</p>
  `;

  const backBtn = document.createElement('button');
  backBtn.className = 'btn btn-primary';
  backBtn.textContent = lang === 'ar' ? 'العودة للوحة الرئيسية' : 'Back to Dashboard';
  backBtn.onclick = () => {
    state.activeAttempt = null;
    render();
  };

  card.appendChild(backBtn);
  container.appendChild(card);
  return container;
}

function renderSetupBoard(lang: Lang): HTMLElement {
  const wrap = document.createElement('div');
  if (!state.project) return wrap;

  const groups: { id: AccountClass; label: string }[] = [
    { id: 'asset', label: t('groupAsset', lang) },
    { id: 'liability', label: t('groupLiability', lang) },
    { id: 'equity', label: t('groupEquity', lang) },
    { id: 'revenue', label: t('groupRevenue', lang) },
    { id: 'expense', label: t('groupExpense', lang) }
  ];

  for (const acc of state.project.accounts) {
    const current = state.setupDraft.get(acc.code) ?? { class: null, normalSide: null };
    const rowCard = document.createElement('div');
    rowCard.style.border = '1px solid var(--border)';
    rowCard.style.borderRadius = '10px';
    rowCard.style.padding = '0.85rem';
    rowCard.style.marginBottom = '0.75rem';
    rowCard.style.background = '#f8fafc';

    const header = document.createElement('div');
    header.style.fontWeight = '700';
    header.style.marginBottom = '0.55rem';
    header.textContent = `${acc.code} — ${pickText(acc.name, lang)}`;
    rowCard.appendChild(header);

    const groupRow = document.createElement('div');
    groupRow.style.display = 'flex';
    groupRow.style.flexWrap = 'wrap';
    groupRow.style.gap = '0.4rem';
    groupRow.style.marginBottom = '0.5rem';

    for (const g of groups) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `btn ${current.class === g.id ? 'btn-primary' : ''}`;
      btn.style.minHeight = '44px';
      btn.style.padding = '0.4rem 0.7rem';
      btn.style.fontSize = '0.85rem';
      btn.textContent = g.label;
      btn.onclick = () => {
        const nextSide: Side =
          current.normalSide ?? (g.id === 'asset' || g.id === 'expense' ? 'debit' : 'credit');
        state.setupDraft.set(acc.code, { class: g.id, normalSide: nextSide });
        render();
      };
      groupRow.appendChild(btn);
    }

    const sideRow = document.createElement('div');
    sideRow.style.display = 'flex';
    sideRow.style.gap = '0.5rem';
    sideRow.style.alignItems = 'center';

    const sideLabel = document.createElement('span');
    sideLabel.style.fontSize = '0.85rem';
    sideLabel.style.color = 'var(--muted)';
    sideLabel.textContent = lang === 'ar' ? 'الطبيعة:' : 'Normal Side:';
    sideRow.appendChild(sideLabel);

    for (const s of ['debit', 'credit'] as Side[]) {
      const sBtn = document.createElement('button');
      sBtn.type = 'button';
      sBtn.className = `btn ${current.normalSide === s ? 'btn-primary' : ''}`;
      sBtn.style.minHeight = '44px';
      sBtn.style.padding = '0.35rem 0.85rem';
      sBtn.style.fontSize = '0.85rem';
      sBtn.textContent = t(s, lang);
      sBtn.onclick = () => {
        state.setupDraft.set(acc.code, { class: current.class, normalSide: s });
        render();
      };
      sideRow.appendChild(sBtn);
    }

    rowCard.append(groupRow, sideRow);
    wrap.appendChild(rowCard);
  }

  return wrap;
}

function renderStepWorkspace(lang: Lang): HTMLElement {
  const container = document.createElement('div');
  container.className = 'container';
  if (!state.project || !state.activeAttempt) return container;

  const steps = getActiveSteps();
  if (state.currentStepIndex >= steps.length) {
    return renderSummary(lang);
  }

  const step = steps[state.currentStepIndex]!;
  const pct = Math.round(((state.currentStepIndex + 1) / steps.length) * 100);

  const card = document.createElement('div');
  card.className = 'card';

  const topMeta = document.createElement('div');
  topMeta.style.display = 'flex';
  topMeta.style.justifyContent = 'space-between';
  topMeta.style.alignItems = 'center';
  topMeta.innerHTML = `
    <span class="badge badge-info">${getStageLabel(step.stage, lang)}</span>
    <span style="font-size:0.85rem; color:var(--muted); font-weight:600;">
      ${lang === 'ar' ? 'الخطوة' : 'Step'} ${state.currentStepIndex + 1} / ${steps.length}
    </span>
  `;

  const track = document.createElement('div');
  track.className = 'progress-track';
  track.innerHTML = `<div class="progress-fill" style="width:${pct}%"></div>`;

  const promptEl = document.createElement('h3');
  promptEl.style.marginTop = '0';
  promptEl.textContent = pickText(step.prompt, lang);

  card.append(topMeta, track, promptEl);

  if (state.activeAttempt.mode === 'practice') {
    const ruleEl = document.createElement('p');
    ruleEl.style.fontSize = '0.9rem';
    ruleEl.style.color = 'var(--muted)';
    ruleEl.textContent = `💡 ${pickText(step.rule, lang)}`;
    card.appendChild(ruleEl);
  }

  if (step.documentId) {
    const doc = state.project.documents.find((d) => d.id === step.documentId);
    if (doc) {
      const docBox = document.createElement('div');
      docBox.className = 'doc-box';
      const stampText = doc.checks.stamped
        ? lang === 'ar'
          ? 'مختوم ومعتمد ✓'
          : 'Officially Stamped ✓'
        : lang === 'ar'
          ? 'بدون ختم رسمي ✗'
          : 'Missing Official Stamp ✗';
      const taxRow = doc.checks.taxNoApplicable
        ? `<div class="doc-field"><span>${lang === 'ar' ? 'الرقم الضريبي' : 'Tax ID'}</span><strong>${doc.taxNumber ?? (lang === 'ar' ? 'غير مدرج' : 'Missing')}</strong></div>`
        : '';

      docBox.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem; margin-bottom:0.5rem;">
          <strong>📄 ${pickText(doc.type, lang)} (#${doc.number})</strong>
          <span class="badge badge-info">${t('trainingWatermark', lang)}</span>
        </div>
        <div class="doc-grid">
          <div class="doc-field"><span>${lang === 'ar' ? 'الجهة' : 'Party'}</span><strong>${pickText(doc.party, lang)}</strong></div>
          <div class="doc-field"><span>${lang === 'ar' ? 'التاريخ' : 'Date'}</span><strong>${doc.date}</strong></div>
          <div class="doc-field"><span>${t('amount', lang)}</span><strong>${formatMoney(doc.amount, state.project.currency.minorUnit, state.project.currency.code, lang)}</strong></div>
          <div class="doc-field"><span>${lang === 'ar' ? 'الختم والاعتماد' : 'Official Stamp'}</span><strong>${stampText}</strong></div>
          ${taxRow}
        </div>
      `;
      card.appendChild(docBox);
    }
  }

  if (step.stage === 'setup') {
    card.appendChild(renderSetupBoard(lang));
  } else if (step.stage === 'document') {
    const decisionWrap = document.createElement('div');
    decisionWrap.style.margin = '1rem 0';
    decisionWrap.innerHTML = `<label style="font-weight:600; display:block; margin-bottom:0.5rem;">${lang === 'ar' ? 'القرار المحاسبي للمستند:' : 'Document Decision:'}</label>`;

    const acceptBtn = document.createElement('button');
    acceptBtn.className = `btn ${state.docDecision === 'accept' ? 'btn-primary' : ''}`;
    acceptBtn.style.marginInlineEnd = '0.5rem';
    acceptBtn.style.minHeight = '44px';
    acceptBtn.textContent = lang === 'ar' ? 'قبول واعتماد المستند' : 'Accept Document';
    acceptBtn.onclick = () => {
      state.docDecision = 'accept';
      state.docReasons.clear();
      render();
    };

    const rejectBtn = document.createElement('button');
    rejectBtn.className = `btn ${state.docDecision === 'reject' ? 'btn-danger' : ''}`;
    rejectBtn.style.minHeight = '44px';
    rejectBtn.textContent = lang === 'ar' ? 'رفض المستند' : 'Reject Document';
    rejectBtn.onclick = () => {
      state.docDecision = 'reject';
      render();
    };

    decisionWrap.append(acceptBtn, rejectBtn);
    card.appendChild(decisionWrap);

    if (state.docDecision === 'reject') {
      const reasonsList: { code: RejectReasonCode; label: { ar: string; en: string } }[] = [
        {
          code: 'INVALID_DATE',
          label: { ar: 'تاريخ خارج الفترة المالية', en: 'Date outside fiscal period' }
        },
        {
          code: 'WRONG_RECIPIENT',
          label: { ar: 'المستند غير موجه باسم الشركة', en: 'Not addressed to the company' }
        },
        {
          code: 'MISSING_STAMP',
          label: { ar: 'نقص الختم أو الاعتماد الرسمي', en: 'Missing official stamp/signature' }
        },
        {
          code: 'INVALID_TAX_NO',
          label: { ar: 'الرقم الضريبي غير صحيح أو مفقود', en: 'Invalid or missing tax number' }
        }
      ];

      const box = document.createElement('div');
      box.style.margin = '0.75rem 0 1rem';
      for (const r of reasonsList) {
        const lbl = document.createElement('label');
        lbl.style.display = 'flex';
        lbl.style.alignItems = 'center';
        lbl.style.gap = '0.5rem';
        lbl.style.minHeight = '44px';
        lbl.style.marginBottom = '0.4rem';

        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.style.width = '20px';
        cb.style.height = '20px';
        cb.checked = state.docReasons.has(r.code);
        cb.onchange = () => {
          if (cb.checked) state.docReasons.add(r.code);
          else state.docReasons.delete(r.code);
        };

        lbl.append(cb, document.createTextNode(r.label[lang]));
        box.appendChild(lbl);
      }
      card.appendChild(box);
    }
  } else {
    const table = document.createElement('table');
    table.className = 'journal-table';
    table.innerHTML = `
      <thead>
        <tr>
          <th style="width:45%">${t('account', lang)}</th>
          <th style="width:20%">${lang === 'ar' ? 'الطرف' : 'Side'}</th>
          <th style="width:25%">${t('amount', lang)} (${state.project.currency.code})</th>
          <th style="width:10%"></th>
        </tr>
      </thead>
    `;
    const tbody = document.createElement('tbody');

    const minorFactor = 10 ** state.project.currency.minorUnit;
    let totalDebitMinor = 0;
    let totalCreditMinor = 0;
    const validLines: JournalLine[] = [];

    state.draftLines.forEach((line, idx) => {
      const val = parseFloat(line.amountMajor);
      if (Number.isFinite(val) && val > 0) {
        const minor = Math.round(val * minorFactor);
        if (line.side === 'debit') totalDebitMinor += minor;
        else totalCreditMinor += minor;
        if (line.account) {
          validLines.push({ account: line.account, side: line.side, amount: minor });
        }
      }

      const tr = document.createElement('tr');

      const tdAcc = document.createElement('td');
      const selAcc = document.createElement('select');
      for (const acc of state.project!.accounts) {
        const opt = document.createElement('option');
        opt.value = acc.code;
        opt.textContent = `${acc.code} - ${pickText(acc.name, lang)}`;
        if (acc.code === line.account) opt.selected = true;
        selAcc.appendChild(opt);
      }
      selAcc.onchange = () => {
        line.account = selAcc.value;
      };
      tdAcc.appendChild(selAcc);

      const tdSide = document.createElement('td');
      const selSide = document.createElement('select');
      for (const s of ['debit', 'credit'] as Side[]) {
        const opt = document.createElement('option');
        opt.value = s;
        opt.textContent = t(s, lang);
        if (s === line.side) opt.selected = true;
        selSide.appendChild(opt);
      }
      selSide.onchange = () => {
        line.side = selSide.value as Side;
        render();
      };
      tdSide.appendChild(selSide);

      const tdAmt = document.createElement('td');
      const inpAmt = document.createElement('input');
      inpAmt.type = 'number';
      inpAmt.min = '0';
      inpAmt.step = 'any';
      inpAmt.value = line.amountMajor;
      inpAmt.placeholder = '0.000';
      inpAmt.oninput = () => {
        line.amountMajor = inpAmt.value;
      };
      inpAmt.onchange = () => render();
      tdAmt.appendChild(inpAmt);

      const tdDel = document.createElement('td');
      if (state.draftLines.length > 2) {
        const delBtn = document.createElement('button');
        delBtn.className = 'btn btn-danger';
        delBtn.textContent = '×';
        delBtn.onclick = () => {
          state.draftLines.splice(idx, 1);
          render();
        };
        tdDel.appendChild(delBtn);
      }

      tr.append(tdAcc, tdSide, tdAmt, tdDel);
      tbody.appendChild(tr);
    });

    table.appendChild(tbody);
    card.appendChild(table);

    const addLineBtn = document.createElement('button');
    addLineBtn.className = 'btn';
    addLineBtn.style.marginBottom = '1rem';
    addLineBtn.textContent = `+ ${t('addLine', lang)}`;
    addLineBtn.onclick = () => {
      state.draftLines.push({
        account: state.project!.accounts[0]?.code ?? '',
        side: 'debit',
        amountMajor: ''
      });
      render();
    };
    card.appendChild(addLineBtn);

    const balanced = isBalanced(validLines);
    const totalsBar = document.createElement('div');
    totalsBar.className = 'totals-bar';
    totalsBar.innerHTML = `
      <span>${t('debit', lang)}: ${formatMoney(totalDebitMinor, state.project.currency.minorUnit, state.project.currency.code, lang)}</span>
      <span>${t('credit', lang)}: ${formatMoney(totalCreditMinor, state.project.currency.minorUnit, state.project.currency.code, lang)}</span>
      <span class="badge ${balanced ? 'badge-success' : 'badge-danger'}">
        ${balanced ? t('balancedLabel', lang) : t('unbalancedLabel', lang)}
      </span>
    `;
    card.appendChild(totalsBar);
  }

  const actionRow = document.createElement('div');
  actionRow.style.display = 'flex';
  actionRow.style.gap = '0.75rem';

  const submitBtn = document.createElement('button');
  submitBtn.className = 'btn btn-primary';
  submitBtn.style.minHeight = '44px';
  submitBtn.textContent = t('submitStep', lang);
  submitBtn.onclick = () => void handleSubmitStep();
  actionRow.appendChild(submitBtn);

  if (state.lastFeedback) {
    const nextBtn = document.createElement('button');
    nextBtn.className = 'btn';
    nextBtn.style.minHeight = '44px';
    nextBtn.textContent = t('nextStep', lang);
    nextBtn.onclick = () => goNextStep();
    actionRow.appendChild(nextBtn);
  }

  card.appendChild(actionRow);

  if (state.lastFeedback) {
    const fb = document.createElement('div');
    fb.className = `feedback-box ${state.lastFeedback.passed ? 'success' : 'error'}`;
    fb.innerHTML = `
      <strong>${state.lastFeedback.message}</strong>
      ${state.activeAttempt.mode === 'practice' ? `<p style="margin:0.4rem 0 0;">${state.lastFeedback.why}</p>` : ''}
    `;
    card.appendChild(fb);
  }

  container.appendChild(card);
  return container;
}

export function render(): void {
  const root = document.getElementById('app');
  if (!root) return;
  root.innerHTML = '';

  const lang = state.settings.lang;
  root.appendChild(renderHeader(lang));

  if (state.loading) {
    const msg = document.createElement('div');
    msg.className = 'container';
    msg.textContent = lang === 'ar' ? 'جاري التحميل...' : 'Loading...';
    root.appendChild(msg);
    return;
  }

  if (state.error) {
    const err = document.createElement('div');
    err.className = 'container';
    err.innerHTML = `<div class="card" style="color:var(--danger)">${state.error}</div>`;
    root.appendChild(err);
    return;
  }

  if (state.showReference) {
    root.appendChild(
      renderReferenceView(lang, () => {
        state.showReference = false;
        render();
      })
    );
    return;
  }

  if (state.activeAttempt) {
    root.appendChild(renderStepWorkspace(lang));
  } else {
    root.appendChild(renderDashboard(lang));
  }
}

export async function initApp(): Promise<void> {
  try {
    state.settings = await getSettings();
    applyDirection(state.settings.lang);

    const res = await fetch('./content/project-service-01.json');
    if (!res.ok) throw new Error('Failed to load project file');
    const json: unknown = await res.json();
    const valid = validateProjectPackage(json);
    if (!valid.ok) throw new Error(`Invalid project: ${valid.errors.join(', ')}`);

    state.project = valid.data;
    state.attempts = await listAttempts(state.project.id);
    state.loading = false;
  } catch (err) {
    state.loading = false;
    state.error = err instanceof Error ? err.message : 'Initialization error';
  }
  render();
}
