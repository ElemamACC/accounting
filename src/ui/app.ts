import {diagnosticFeedback} from '../domain/diagnostics.js';
import { safeHtml } from './safeHtml.js';
import { parseMinor } from '../domain/money.js';
import { loadVerifiedProject } from '../storage/packageStore.js';
import { renderLiveBalanceWidget } from './components/balanceScale.js';
import { VIEW_REGISTRY, type LazyViewName } from './viewRegistry.js';
import { createSkeleton } from './components/skeleton.js';
import {
  applyAuditAccessibility,
  formatSafeAttemptMeta,
  formatSafeNoticeBanner,
  formatSafeProjectTitle
} from './auditHelper.js';
import { refreshRuntimeConfig } from '../storage/packageStore.js';
import { configureCloudflareAnalytics } from './analytics.js';
import { migrateAttemptRecord } from '../domain/migrations.js';
import {
  isAssessmentErrorCode,
  parseAdaptiveLearningData,
  recordPracticeAnswer
} from '../domain/adaptive.js';
import type { AdaptiveLearningData } from '../domain/adaptive.js';
import type { AppRuntimeConfig } from '../domain/packagesConfig.js';
import type {
  AccountClass,
  AttemptDraftRecord,
  AttemptMode,
  AttemptRecord,
  DocumentResponse,
  JournalLine,
  JournalResponse,
  Lang,
  ProficiencyLevel,
  ProjectPackage,
  RejectReasonCode,
  SetupResponse,
  Side,
  StatementBucket,
  StatementsResponse,
  StepAnswer,
  StepDef,
  UserSettings
} from '../domain/types.js';
import {
  beginAttempt, hasOpenExam, claimExam, subscribeExamChanges,
  exportBackup,
  getAttemptDraft,
  getSettings,
  importBackup,
  listAttempts,
  deleteAttemptDraft,
  saveAttempt,
  saveAttemptDraft,
  saveSettings
} from '../storage/db.js';
import { formatMoney, pickText, t, type UiKey } from '../i18n/strings.js';

interface DraftLine {
  account: string;
  side: Side | '';
  amountMajor: string;
}

interface SetupDraftItem {
  class?: AccountClass;
  normalSide?: Side;
}

interface ProjectOption {
  id: string;
  path: string;
  typeLabel: { ar: string; en: string };
  title: { ar: string; en: string };
}

const AVAILABLE_PROJECTS: ProjectOption[] = [
  {
    id: 'service-01',
    path: './content/project-service-01.json',
    typeLabel: { ar: 'خدمي', en: 'Service' },
    title: {
      ar: 'شركة الأفق للخدمات الاستشارية',
      en: 'Al-Ofoq Consulting Services'
    }
  },
  {
    id: 'merchandising-01',
    path: './content/project-merchandising-01.json',
    typeLabel: { ar: 'تجاري', en: 'Merchandising' },
    title: {
      ar: 'شركة النور للتجارة والتوريدات',
      en: 'Al-Noor Trading Co.'
    }
  },
  {
    id: 'manufacturing-01',
    path: './content/project-manufacturing-01.json',
    typeLabel: { ar: 'صناعي', en: 'Manufacturing' },
    title: {
      ar: 'مصنع الواحة للصناعات الغذائية',
      en: 'Al-Waha Food Industries'
    }
  },
  {
    id: 'ecommerce-01',
    path: './content/project-ecommerce-01.json',
    typeLabel: { ar: 'تجارة إلكترونية', en: 'E-Commerce' },
    title: {
      ar: 'منصة المتجر الرقمي',
      en: 'Digital Store Platform'
    }
  },
  {
    id: 'realestate-01',
    path: './content/project-realestate-01.json',
    typeLabel: { ar: 'تطوير عقاري', en: 'Real Estate' },
    title: {
      ar: 'شركة البنيان للتطوير العقاري',
      en: 'Al-Bunyan Real Estate'
    }
  },
  {
    id: 'agriculture-01',
    path: './content/project-agriculture-01.json',
    typeLabel: { ar: 'زراعة وثروة حيوانية', en: 'Agriculture IAS 41' },
    title: {
      ar: 'شركة الواحة الخضراء',
      en: 'Green Oasis Agri'
    }
  },
{"id": "construction-01", "path": "./content/project-construction-cycle-01.json", "typeLabel": {"ar": "المقاولات", "en": "Construction"}, "title": {"ar": "دورة المقاولات", "en": "Construction accounting cycle"}},
{"id": "concrete-01", "path": "./content/project-concrete-cycle-01.json", "typeLabel": {"ar": "الخرسانة الجاهزة", "en": "Concrete"}, "title": {"ar": "دورة الخرسانة الجاهزة", "en": "Concrete accounting cycle"}},
{"id": "customs-01", "path": "./content/project-customs-cycle-01.json", "typeLabel": {"ar": "التخليص الجمركي", "en": "Customs"}, "title": {"ar": "دورة التخليص الجمركي", "en": "Customs accounting cycle"}},
{"id": "restaurant-01", "path": "./content/project-restaurant-cycle-01.json", "typeLabel": {"ar": "المطاعم", "en": "Restaurant"}, "title": {"ar": "دورة المطاعم", "en": "Restaurant accounting cycle"}},
{"id": "hotel-01", "path": "./content/project-hotel-cycle-01.json", "typeLabel": {"ar": "الفنادق", "en": "Hotel"}, "title": {"ar": "دورة الفنادق", "en": "Hotel accounting cycle"}},
{"id": "healthcare-01", "path": "./content/project-healthcare-cycle-01.json", "typeLabel": {"ar": "الرعاية الصحية", "en": "Healthcare"}, "title": {"ar": "دورة الرعاية الصحية", "en": "Healthcare accounting cycle"}}
];

type ActiveView =
  | 'dashboard'
  | 'reference'
  | 'archive'
  | 'erp'
  | 'packages'
  | 'about'
  | 'managerial'
  | 'analysis'
  | 'feasibility'
  | 'assets'
  | 'toolbox'
  | 'treasury'
  | 'trade'
  | 'audit'
  | 'readiness'
  | 'library'
  | 'cv'
  | 'practice'
  | 'sectors' | 'chartLab' | 'officeAcademy';

const VALID_VIEWS = new Set<ActiveView>([
  'dashboard', 'reference', 'archive', 'erp', 'packages', 'about', 'managerial',
  'analysis', 'feasibility', 'assets', 'toolbox', 'treasury', 'trade', 'audit',
  'readiness', 'library', 'practice', 'sectors', 'cv', 'chartLab', 'officeAcademy'
]);

async function handleRoute():Promise<void> {
  state.allAttempts = await listAttempts();
  const open = state.allAttempts.some(a=>a.mode==='exam'&&a.status==='in_progress');
  const auto = localStorage.getItem('elemamacc-autostart-practice');
  const pending = localStorage.getItem('elemamacc-open-project');
  localStorage.removeItem('elemamacc-autostart-practice');
  localStorage.removeItem('elemamacc-open-project');
  if (open) { state.activeView='dashboard'; render(); return; }
  if (auto || pending) { if (await switchProject((auto || pending)! ) && auto) await startAttempt('practice'); return; }
  const route = window.location.hash.slice(1) as ActiveView;
  if (!VALID_VIEWS.has(route)) return;
  state.activeView=route; state.error=null; clearAttemptForNavigation(); render();
}
window.addEventListener('hashchange',()=>void handleRoute().catch(e=>reportFailure(e,'تعذر التنقل','Navigation failed')));
window.addEventListener('popstate',()=>void handleRoute().catch(e=>reportFailure(e,'تعذر التنقل','Navigation failed')));

interface AppState {
  loading: boolean;
  error: string | null;
  settings: UserSettings;
  appConfig: AppRuntimeConfig | null;
  selectedProjectPath: string;
  project: ProjectPackage | null;
  attempts: AttemptRecord[];
  allAttempts: AttemptRecord[];
  activeAttempt: AttemptRecord | null;
  currentStepIndex: number;
  draftLines: DraftLine[];
  closingLines: DraftLine[];
  statementBuckets: Record<string, StatementBucket>;
  setupDraft: Record<string, SetupDraftItem>;
  docDecision: 'accept' | 'reject' | null;
  docReasons: Set<RejectReasonCode>;
  activeView: ActiveView;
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
  appConfig: null,
  selectedProjectPath: './content/project-service-01.json',
  project: null,
  attempts: [],
  allAttempts: [],
  activeAttempt: null,
  currentStepIndex: 0,
  draftLines: [],
  closingLines: [],
  statementBuckets: {},
  setupDraft: {},
  docDecision: null,
  docReasons: new Set(),
  activeView: 'dashboard',
  lastFeedback: null
};

function showErrorToast(message: string): void {
  let toast = document.getElementById('app-error-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'app-error-toast';
    toast.className = 'app-toast';
    toast.setAttribute('role', 'alert');
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.hidden = false;
  window.setTimeout(() => {
    toast?.remove();
  }, 6000);
}

function reportFailure(error: unknown, arMessage: string, enMessage: string): void {
  console.error('Application operation failed', error);
  state.error = null;
  showErrorToast(state.settings.lang === 'ar' ? arMessage : enMessage);
}

function clearAttemptForNavigation(): void {
  if (
    state.activeAttempt?.mode !== 'exam' ||
    state.activeAttempt.status !== 'in_progress'
  ) {
    state.activeAttempt = null;
  }
}

function makeEmptyLines(): DraftLine[] {
  return [
    { account: '', side: '', amountMajor: '' },
    { account: '', side: '', amountMajor: '' }
  ];
}

function getActiveSteps(): StepDef[] {
  if (!state.project) return [];
  if (state.activeAttempt?.stepIds) {
    const stepsById = new Map(state.project.steps.map((step) => [step.id, step]));
    return state.activeAttempt.stepIds
      .map((stepId) => stepsById.get(stepId))
      .filter((step): step is StepDef => step !== undefined);
  }
  if (state.activeAttempt && state.activeAttempt.projectVersion === '1.0.0') {
    return state.project.steps.filter(
      (s) => s.stage === 'journal' || s.stage === 'adjustment'
    );
  }
  if (state.activeAttempt && state.activeAttempt.projectVersion === '2.0.0') {
    return state.project.steps.filter((s) => s.stage !== 'statements');
  }
  return state.project.steps;
}

function resetStepInputs(): void {
  state.draftLines = makeEmptyLines();
  state.closingLines = makeEmptyLines();
  state.docDecision = null;
  state.docReasons = new Set();
  state.lastFeedback = null;

  state.setupDraft = {};
  state.statementBuckets = {};
}

function persistCurrentDraft(): Promise<void> {
  const attempt = state.activeAttempt;
  const project = state.project;
  const step = getActiveSteps()[state.currentStepIndex];
  if (!attempt || !project || !step) return Promise.resolve();

  const draft: AttemptDraftRecord = {
    attemptId: attempt.attemptId,
    projectId: project.id,
    projectVersion: project.version,
    stepId: step.id,
    journalLines: state.draftLines.map((line) => ({ ...line })),
    closingLines: state.closingLines.map((line) => ({ ...line })),
    setup: Object.fromEntries(
      Object.entries(state.setupDraft).map(([code, value]) => [code, { ...value }])
    ),
    statementBuckets: { ...state.statementBuckets },
    documentDecision: state.docDecision,
    documentReasons: Array.from(state.docReasons),
    updatedAt: new Date().toISOString()
  };
  return saveAttemptDraft(draft);
}

function scheduleDraftSave(): void {
  void persistCurrentDraft().catch((err: unknown) => {
    reportFailure(
      err,
      'تعذر حفظ المسودة على هذا الجهاز.',
      'The draft could not be saved on this device.'
    );
  });
}
function recordAdaptiveGrade(
  grade: { score: number; feedback: { code: string }[] },
  attemptCompleted: boolean
): void {
  const attempt = state.activeAttempt;
  if (!attempt || attempt.mode !== 'practice') return;
  try {
    const data: AdaptiveLearningData = parseAdaptiveLearningData(
      localStorage.getItem('elemamacc-adaptive-learning-v1')
    );
    const updated = recordPracticeAnswer(
      data,
      attempt.attemptId,
      new Date().toISOString(),
      grade.feedback
        .map((item) => item.code)
        .filter(isAssessmentErrorCode),
      grade.score,
      attemptCompleted
    );
    localStorage.setItem(
      'elemamacc-adaptive-learning-v1',
      JSON.stringify(updated)
    );
    if (state.lastFeedback && data.focusedCategory && !updated.focusedCategory) {
      state.lastFeedback.message +=
        state.settings.lang === 'ar'
          ? ' أُغلقت نقطة الضعف بعد ثلاثة تمارين متتالية بدرجة 80% فأكثر.'
          : ' Weakness closed after three consecutive exercises scoring at least 80%.';
    }
  } catch (error) {
    if (state.lastFeedback) {
      console.error('Unable to save adaptive progress', error);
      state.lastFeedback.message += state.settings.lang === 'ar'
        ? ' تعذر حفظ تقدم المسار التكيفي.'
        : ' Adaptive progress could not be saved.';
    }
  }
}

async function loadAttemptsForProject(project: ProjectPackage): Promise<AttemptRecord[]> {
  const attempts = await listAttempts();
  const migrated = attempts.map((attempt) => migrateAttemptRecord(attempt, project));
  await Promise.all(
    migrated.map((attempt, index) =>
      attempt === attempts[index] ? Promise.resolve() : saveAttempt(attempt)
    )
  );
  return migrated;
}

function formatSmartJournalHint(feedback: { code: string; detail?: string }[], accounts: ProjectPackage['accounts'], lang: Lang): string {
  const ar = lang === 'ar';
  const accMap = new Map(accounts.map((a) => [a.code, `${a.code} (${pickText(a.name, lang)})`]));
  const notes: string[] = [];
  for (const item of feedback) {
    const label = item.detail ? (accMap.get(item.detail) ?? item.detail) : '';
    if (item.code === 'WRONG_SIDE' && label) {
      notes.push(ar ? `• الحساب ${label} صحيح، لكنه مسجل في الطرف العكسي (مدين/دائن).` : `• Account ${label} is right, but placed on the opposite side (Debit/Credit).`);
    } else if (item.code === 'WRONG_AMOUNT' && label) {
      notes.push(ar ? `• طرف الحساب ${label} صحيح، لكن المبلغ يحتاج مراجعة.` : `• Side for ${label} is right, but the amount needs checking.`);
    } else if (item.code === 'WRONG_ACCOUNT' && label) {
      notes.push(ar ? `• القيد يتطلب استخدام الحساب ${label}.` : `• This entry requires account ${label}.`);
    }
  }
  return notes.length > 0 ? '\n' + notes.slice(0, 3).join('\n') : '';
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
  const level: ProficiencyLevel =
    score >= 90 ? 'excellent' :
      score >= 75 ? 'very_good' :
        score >= 65 ? 'good' :
          score >= 50 ? 'intermediate' : 'beginner';
  const labels: Record<ProficiencyLevel, { ar: string; en: string }> = {
    beginner: { ar: 'مبتدئ', en: 'Beginner' },
    intermediate: { ar: 'متوسط', en: 'Intermediate' },
    good: { ar: 'جيد', en: 'Good' },
    very_good: { ar: 'جيد جداً', en: 'Very Good' },
    excellent: { ar: 'ممتاز', en: 'Excellent' }
  };
  return labels[level][lang];
}

function getLevelName(level: ProficiencyLevel, lang: Lang): string {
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

function getPriorJournalEntries(upToIndex: number): JournalLine[][] {
  if (!state.project) return [];
  const steps = getActiveSteps();
  const entries: JournalLine[][] = [];
  for (let i = 0; i < upToIndex; i++) {
    const s = steps[i];
    if (!s) continue;
    if (s.stage === 'setup' || s.stage === 'document' || s.stage === 'statements') continue;
    const ans = state.activeAttempt?.answers.find(a=>a.stepId===s.id);
    if (ans?.response.kind==='journal' && ans.score===100) entries.push(ans.response.lines);
  }
  return entries;
}

async function switchProject(path: string): Promise<boolean> {
  path = AVAILABLE_PROJECTS.find(p=>p.id===path||p.path===path)?.path ?? "";
  if (!path) return false;
  if (await hasOpenExam()) {
    showErrorToast(
      state.settings.lang === 'ar'
        ? 'أكمل محاولة الاختبار قبل تغيير المشروع.'
        : 'Complete the active exam before switching projects.'
    );
    return false;
  }
  state.loading = true;
  state.error = null;
  state.selectedProjectPath = path;
  state.activeAttempt = null;
  state.activeView = 'dashboard';
  render();

  try {
    state.project = await loadVerifiedProject(path);
    state.allAttempts = await loadAttemptsForProject(state.project);
    state.attempts = state.allAttempts.filter((a) => a.projectId === state.project!.id);
    state.loading = false;
  } catch (err) {
    state.loading = false;
    state.activeView = 'dashboard';
    state.error = null;
    reportFailure(
      err,
      'تعذر تحميل المشروع. تحقق من الحزمة وحاول مجدداً.',
      'The project could not be loaded. Check the package and try again.'
    );
  }
  render();
  return state.project !== null && !state.error && state.project.id===AVAILABLE_PROJECTS.find(p=>p.path===path)?.id;
}

let starting = false;
async function startAttempt(mode: AttemptMode): Promise<void> {
  if (starting) return; starting=true;
  try { await startAttemptInner(mode); } finally {starting=false;}
}
async function startAttemptInner(mode: AttemptMode): Promise<void> {
  if (await hasOpenExam()) {showErrorToast(state.settings.lang==='ar'?'يوجد اختبار مفتوح':'An exam is open');return;}
  if (!state.project) return;
  const { RUBRIC_VERSION } = await import('../domain/engine.js');
  const now = new Date().toISOString();
  const attempt: AttemptRecord = {
    schemaVersion: 1,
    attemptId: crypto.randomUUID(),
    projectId: state.project.id,
    projectVersion: state.project.version,
    stepIds: state.project.steps.map(s=>s.id),
    rubricVersion: RUBRIC_VERSION,
    mode,
    status: 'in_progress',
    startedAt: now,
    updatedAt: now,
    answers: [],
    finalScore: null
  };
  state.error = null;
  await beginAttempt(attempt);
  state.allAttempts = await loadAttemptsForProject(state.project);
  state.attempts = state.allAttempts.filter((a) => a.projectId === state.project!.id);
  state.activeAttempt = attempt;
  state.activeView = 'dashboard';
  state.currentStepIndex = 0;
  resetStepInputs();
  await persistCurrentDraft();
  render();
}

async function resumeAttempt(attempt: AttemptRecord): Promise<void> {
  if (attempt.status==='in_progress' && attempt.mode==='exam') { try {await claimExam(attempt.attemptId);} catch(e) {reportFailure(e,'الاختبار مفتوح في تبويب آخر','Exam is open in another tab');return;} }
  else if (await hasOpenExam()) return;
  const opt=AVAILABLE_PROJECTS.find(p=>p.id===attempt.projectId);
  if (!opt) return;
  try {state.project=await loadVerifiedProject(opt.path,attempt.projectVersion);} catch(e) {reportFailure(e,'نسخة المشروع غير متاحة','Historical project version unavailable');return;}
  state.selectedProjectPath=opt.path;
  if (!state.project || (attempt.stepIds && attempt.stepIds.some(id=>!state.project!.steps.some(s=>s.id===id)))) return;
  state.error = null;
  state.activeAttempt = attempt;
  state.activeView = 'dashboard';
  const steps = getActiveSteps();
  const answeredIds = new Set(attempt.answers.map((a) => a.stepId));
  const nextIdx = steps.findIndex((s) => !answeredIds.has(s.id));
  state.currentStepIndex = nextIdx === -1 ? steps.length : nextIdx;
  resetStepInputs();
  try {
    const draft = await getAttemptDraft(attempt.attemptId);
    const draftIndex = draft
      ? steps.findIndex((step) => step.id === draft.stepId)
      : -1;
    if (
      draft &&
      draft.projectId === state.project.id &&
      draft.projectVersion === state.project.version &&
      draftIndex >= 0 &&
      !answeredIds.has(draft.stepId)
    ) {
      state.currentStepIndex = draftIndex;
      state.draftLines = draft.journalLines.map((line) => ({ ...line }));
      state.closingLines = draft.closingLines.map((line) => ({ ...line }));
      state.setupDraft = Object.fromEntries(
        Object.entries(draft.setup).map(([code, value]) => [code, { ...value }])
      );
      state.statementBuckets = { ...draft.statementBuckets };
      state.docDecision = draft.documentDecision;
      state.docReasons = new Set(draft.documentReasons);
    }
  } catch (err) {
    console.error('Unable to restore attempt draft', err);
    showErrorToast(
      state.settings.lang === 'ar'
        ? 'تعذر استعادة المسودة؛ بقيت المحاولة محفوظة.'
        : 'The draft could not be restored; the saved attempt remains available.'
    );
  }
  render();
}

function parseDraftLines(lines: DraftLine[], minorFactor: number): JournalLine[] {
  const parsed: JournalLine[] = [];
  for (const line of lines) {
    if (!line.account && !line.side && !line.amountMajor.trim()) continue;
    const val=parseMinor(line.amountMajor,Math.round(Math.log10(minorFactor)));
    if (!line.account || !line.side || val===null || val<=0 || !state.project?.accounts.some(a=>a.code===line.account)) throw new RangeError('Invalid journal amount or account');
    parsed.push({account:line.account,side:line.side,amount:val});
  }
  return parsed;
}
let submitting=false;
async function handleSubmitStep():Promise<void> {
 if(submitting) return; submitting=true;
 try {await submitStepInner();} catch(e) {reportFailure(e,'تحقق من البيانات أو ملكية الاختبار','Check journal fields or exam ownership');} finally{submitting=false;}
}
async function submitStepInner(): Promise<void> {
  if (!state.project || !state.activeAttempt) return;
  const engine = await import('../domain/engine.js');
  const steps = getActiveSteps();
  const step = steps[state.currentStepIndex];
  if (!step || state.activeAttempt.status!=='in_progress') return;
  if (state.activeAttempt.mode==='exam') await claimExam(state.activeAttempt.attemptId);
  else if(await hasOpenExam()) return;
  const lang = state.settings.lang;
  const minorFactor = 10 ** state.project.currency.minorUnit;
  const whyText = pickText(step.why, lang);
  const prevTries = state.activeAttempt.answers.find(a=>a.stepId===step.id)?.tryNo??0;

  let answer: StepAnswer;
  let submittedGrade: { score: number; feedback: { code: string }[] } | null = null;

  if (step.stage === 'setup') {
    if (
      state.project.accounts.some(
        (acc) =>
          !state.setupDraft[acc.code]?.class ||
          !state.setupDraft[acc.code]?.normalSide
      )
    ) {
      state.lastFeedback = {
        score: 0,
        passed: false,
        message:
          lang === 'ar'
            ? 'صنّف كل حساب وحدد طبيعته قبل اعتماد الإجابة.'
            : 'Classify every account and select its normal side before submitting.',
        why: whyText
      };
      render();
      return;
    }

    const classifications = state.project.accounts.map((acc) => ({
      code: acc.code,
      class: state.setupDraft[acc.code]?.class,
      normalSide: state.setupDraft[acc.code]?.normalSide
    }));
    const response: SetupResponse = { kind: 'setup', classifications };
    const evalRes = engine.gradeSetupStep(state.project.accounts, response);
    submittedGrade = evalRes;

    answer = {
      stepId: step.id,
      tryNo: prevTries + 1,
      response,
      score: evalRes.score
    };

    state.lastFeedback = {
      score: evalRes.score,
      passed: evalRes.passed,
      message: evalRes.passed
        ? lang === 'ar'
          ? 'تم تأسيس دليل الحسابات وتصنيف جميع المجموعات بدقة 100%!'
          : 'Chart of accounts setup classified 100% accurately!'
        : lang === 'ar'
          ? `الدرجة: ${evalRes.score}/100 — راجع تصنيف المجموعة أو الطبيعة (مدين/دائن) لبعض الحسابات.`
          : `Score: ${evalRes.score}/100 — Review account group or normal side for some accounts.`,
      why: whyText
    };
  } else if (step.stage === 'document' && step.documentId) {
    const doc = state.project.documents.find((d) => d.id === step.documentId);
    if (!doc) return;
    if (!state.docDecision) {
      state.lastFeedback = {
        score: 0,
        passed: false,
        message:
          lang === 'ar'
            ? 'اختر قبول المستند أو رفضه قبل اعتماد الإجابة.'
            : 'Choose whether to accept or reject the document before submitting.',
        why: whyText
      };
      render();
      return;
    }
    const reasons = Array.from(state.docReasons);
    const response: DocumentResponse = {
      kind: 'document',
      decision: state.docDecision,
      reasons
    };
    const evalRes = engine.gradeDocumentStep(doc, response);
    submittedGrade = evalRes;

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
            ? 'قرار سليم ومطابق للرقابة المستندية!'
            : 'Correct document control decision!'
          : lang === 'ar'
            ? `الدرجة: ${evalRes.score}/100 — راجع شروط اعتماد المستند وأسباب الرفض المرمزة.`
            : `Score: ${evalRes.score}/100 — Review document validity checks and coded rejection reasons.`,
      why: whyText
    };
  } else if (step.stage === 'statements') {
    const parsedClosing = parseDraftLines(state.closingLines, minorFactor);
    if (parsedClosing.length > 0 && !engine.isBalanced(parsedClosing)) {
      state.lastFeedback = {
        score: 0,
        passed: false,
        message:
          lang === 'ar'
            ? 'قيد الإقفال غير متوازن! يجب أن يتساوى مجموع المدين مع الدائن قبل الإرسال.'
            : 'Closing entry is unbalanced! Total debits must equal total credits before submission.',
        why: whyText
      };
      render();
      return;
    }

    const priorEntries = getPriorJournalEntries(state.currentStepIndex);
    const tb = engine.computeTrialBalance(state.project.accounts, priorEntries);
    const activeAccounts = tb.rows
      .map((r) => r.account)
      .filter((a) => a.fsLine !== 'income_summary');

    if (activeAccounts.some((acc) => !state.statementBuckets[acc.code])) {
      state.lastFeedback = {
        score: 0,
        passed: false,
        message:
          lang === 'ar'
            ? 'صنّف كل حساب ظاهر قبل اعتماد القوائم.'
            : 'Classify every displayed account before submitting the statements.',
        why: whyText
      };
      render();
      return;
    }

    const response: StatementsResponse = {
      kind: 'statements',
      classifications: activeAccounts.map((acc) => ({
        code: acc.code,
        bucket: state.statementBuckets[acc.code]
      })),
      closingLines: parsedClosing
    };

    const evalRes = engine.gradeStatementsStep(state.project.accounts, priorEntries, response);
    submittedGrade = evalRes;

    answer = {
      stepId: step.id,
      tryNo: prevTries + 1,
      response,
      score: evalRes.score
    };

    state.lastFeedback = {
      score: evalRes.score,
      passed: evalRes.passed,
      message: evalRes.passed
        ? lang === 'ar'
          ? 'تصنيف القوائم المالية وقيود الإقفال صحيحة 100%!'
          : 'Financial statements classification and closing entries 100% correct!'
        : lang === 'ar'
          ? `الدرجة: ${evalRes.score}/100 — راجع تصنيف بنود IFRS 18 / المركز المالي أو إقفال الحسابات المؤقتة في 3900 ثم 3200.`
          : `Score: ${evalRes.score}/100 — Review IFRS 18 / Balance Sheet buckets or closing temporary accounts via 3900 to 3200.`,
      why: whyText
    };
  } else {
    const inspection = step.documentId ? steps.find(st=>st.stage==='document'&&st.documentId===step.documentId) : undefined;
    const decision = inspection ? state.activeAttempt.answers.find(a=>a.stepId===inspection.id) : undefined;
    if (inspection && (!decision || decision.response.kind!=='document' || decision.response.decision!=='accept' || decision.score!==100)) {
      if (state.activeAttempt.mode==='practice') {state.currentStepIndex=steps.indexOf(inspection);resetStepInputs();showErrorToast(lang==='ar'?'راجع قرار المستند قبل الترحيل':'Review document decision before posting');render();return;}
    }
    const parsedLines = parseDraftLines(state.draftLines, minorFactor);

    if (parsedLines.length > 0 && !engine.isBalanced(parsedLines)) {
      state.lastFeedback = {
        score: 0,
        passed: false,
        message:
          lang === 'ar'
            ? 'القيد غير متوازن! لا يُقبل إرسال قيد غير متوازن ولا يُحتسب محاولة.'
            : 'Unbalanced entry! An unbalanced journal entry cannot be submitted.',
        why: whyText
      };
      render();
      return;
    }

    const response: JournalResponse = {
      kind: 'journal',
      lines: parsedLines
    };
    const evalRes = inspection && (!decision || decision.score!==100 || decision.response.kind!=='document' || decision.response.decision!=='accept') ? {score:0,passed:false,feedback:[{code:'DOC_WRONG_DECISION'} as const]} : engine.gradeJournalStep(step, response);
    submittedGrade = evalRes;

    answer = {
      stepId: step.id,
      tryNo: prevTries + 1,
      response,
      score: evalRes.score
    };

    const smartHint = evalRes.score < 100 && state.activeAttempt.mode === 'practice' ? formatSmartJournalHint(evalRes.feedback, state.project.accounts, lang) : '';
    state.lastFeedback = {
      score: evalRes.score,
      passed: evalRes.score === 100,
      message:
        evalRes.score === 100
          ? lang === 'ar'
            ? 'قيد محاسبي صحيح ومتوازن 100%!'
            : '100% Correct and balanced journal entry!'
          : lang === 'ar'
            ? `الدرجة: ${evalRes.score}/100 — راجع أطراف القيد والمبالغ.${smartHint}`
            : `Score: ${evalRes.score}/100 — Review accounts, sides, and amounts.${smartHint}`,
      why: whyText
    };
  }

  if (submittedGrade && state.activeAttempt.mode==='practice') {
    if(state.lastFeedback)state.lastFeedback.why=diagnosticFeedback(step,submittedGrade.feedback.map(f=>f.code),lang);
    const alreadyAnswered = state.activeAttempt.answers.filter(
      (item) => item.stepId !== step.id
    ).length;
    recordAdaptiveGrade(submittedGrade, alreadyAnswered + 1 >= steps.length);
  }

  if (state.activeAttempt.mode === 'exam' && prevTries > 0) {
    goNextStep();
    return;
  }

  const byId = new Map(state.activeAttempt.answers.map(a=>[a.stepId,a]));
  byId.set(answer.stepId,answer);
  const filtered = steps.flatMap(st=>byId.has(st.id)?[byId.get(st.id)!]:[]);
  state.activeAttempt.answers = filtered;
  state.activeAttempt.updatedAt = new Date().toISOString();

  if (filtered.length >= steps.length) {
    state.activeAttempt.status = 'completed';
    state.activeAttempt.finalScore = engine.computeWeightedAttemptScore(steps, filtered);
  }

  if (state.activeAttempt.mode==='exam') state.lastFeedback=null;
  await saveAttempt(state.activeAttempt);
  await deleteAttemptDraft(state.activeAttempt.attemptId);
  state.allAttempts = await listAttempts();
  state.attempts = state.allAttempts.filter((a) => a.projectId === state.project!.id);
  if (state.activeAttempt.mode==='exam') {state.currentStepIndex=state.activeAttempt.status==='completed'?steps.length:state.currentStepIndex+1;resetStepInputs();await persistCurrentDraft();}
  render();
}

function goNextStep(): void {
  const steps = getActiveSteps();
  if (!state.activeAttempt?.answers.some(a=>a.stepId===steps[state.currentStepIndex]?.id)) return;
  if (state.currentStepIndex < steps.length - 1) {
    state.currentStepIndex++;
    resetStepInputs();
  } else {
    state.currentStepIndex = steps.length;
  }
  scheduleDraftSave();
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
    if (await hasOpenExam()) return;
    const file = input.files?.[0];
    if (!file || file.size>10*1024*1024) return;
    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      await importBackup(parsed, 'merge');
      state.settings = await getSettings();
      applyDirection(state.settings.lang);
      state.allAttempts = await listAttempts();
      if (state.project) {
        state.attempts = state.allAttempts.filter((a) => a.projectId === state.project!.id);
      }
      render();
    } catch (err) {
      reportFailure(
        err,
        'تعذر استيراد النسخة الاحتياطية. لم تتغير بياناتك.',
        'The backup could not be imported. Your data was not changed.'
      );
    }
  };
  input.click();
}
function renderHeader(lang: Lang): HTMLElement {
  const header = document.createElement('header');
  header.className = 'app-header';

  const brand = document.createElement('div');
  brand.className = 'brand';
  brand.innerHTML = safeHtml(`<h1 style='display:flex;align-items:center;gap:.45rem'><span class='brand-mark' aria-hidden='true'><svg width='18' height='18' viewBox='0 0 24 24' fill='none' stroke='#fff' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'><path d='M12 2L2 7l10 5 10-5-10-5z'/><path d='M2 17l10 5 10-5'/><path d='M2 12l10 5 10-5'/></svg></span>ElemamACC</h1>`);

  const searchWrap = document.createElement('div');
  searchWrap.className = 'header-search';
  const searchInput = document.createElement('input');
  searchInput.type = 'search';
  searchInput.setAttribute('aria-label', lang === 'ar' ? 'بحث سريع' : 'Quick search');
  searchInput.placeholder = lang === 'ar' ? 'بحث سريع…' : 'Quick search…';
  searchInput.onfocus = () => {
    void import('./components/quickSearch.js')
      .then(({ initializeQuickSearch }) =>
        initializeQuickSearch(searchInput, lang, (route) => {
          clearAttemptForNavigation();
          state.activeView = route;
          render();
        })
      )
      .catch((error: unknown) =>
        reportFailure(error, 'تعذر تحميل البحث السريع.', 'Quick search could not be loaded.')
      );
  };
  searchWrap.appendChild(searchInput);

  const actions = document.createElement('div');
  actions.className = 'header-actions';
  actions.setAttribute('role', 'navigation');
  actions.setAttribute('aria-label', lang === 'ar' ? 'القائمة الرئيسية' : 'Main Navigation');

  const installBtn = document.createElement('button');
  installBtn.type = 'button';
  installBtn.className = 'btn topbar-control topbar-install';
  installBtn.setAttribute('aria-label', lang === 'ar' ? 'تحميل التطبيق' : 'Install the app');
  installBtn.innerHTML = safeHtml('<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>');
  installBtn.onclick = () => {
    if (state.allAttempts.some(a=>a.status==='in_progress'&&a.mode==='exam')) return;
    void VIEW_REGISTRY.homeExperience()
      .then((view) => view.openInstallDialog(lang))
      .catch(() => {
        clearAttemptForNavigation();
        state.activeView = 'about';
        render();
      });
  };

  const themeBtn = document.createElement('button');
  themeBtn.type = 'button';
  themeBtn.className = 'btn topbar-control';
  themeBtn.setAttribute('aria-label', lang === 'ar' ? 'تغيير المظهر' : 'Toggle appearance');
  themeBtn.innerHTML = safeHtml(document.documentElement.dataset.theme === 'dark' ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>' : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>');
  themeBtn.onclick = async () => {
    const view = await VIEW_REGISTRY.homeExperience();
    view.toggleTheme(lang);
    render();
  };

  const langBtn = document.createElement('button');
  langBtn.id = 'btn-toggle-lang';
  langBtn.className = 'btn topbar-control';
  langBtn.setAttribute('aria-label', t('languageToggle', lang));
  langBtn.textContent = lang === 'ar' ? 'EN' : 'ع';
  langBtn.onclick = async () => {
    state.settings.lang = lang === 'ar' ? 'en' : 'ar';
    applyDirection(state.settings.lang);
    await saveSettings(state.settings);
    render();
  };

  actions.append(installBtn, themeBtn, langBtn);
  header.append(brand, searchWrap, actions);
  return header;
}

function renderDashboard(lang: Lang): HTMLElement {
  const container = document.createElement('div');
  container.className = 'container dashboard-bento';
  if (!state.project) return container;
  const homeMount = document.createElement('div');
  homeMount.className = 'dashboard-experience-mount';
  container.appendChild(homeMount);
  void VIEW_REGISTRY.homeExperience().then((view) => {
    if (!homeMount.isConnected) return;
    homeMount.replaceWith(view.renderHomeExperience(lang, state.allAttempts, (route) => { state.activeView = route; clearAttemptForNavigation(); render(); }, () => { state.activeView = 'cv'; clearAttemptForNavigation(); render(); }));
  }).catch((error: unknown) => { console.error('Home error', error); homeMount.textContent = lang === 'ar' ? 'تعذر تحميل الصفحة الرئيسية.' : 'Home could not be loaded.'; });
  if (state.appConfig && state.appConfig.announcements.length > 0) {
    const safeText = formatSafeNoticeBanner(state.appConfig.announcements[0]?.text, lang);
    if (safeText) { const noticeCard = document.createElement('div'); noticeCard.className = 'feedback-box'; noticeCard.style.margin = '0'; noticeCard.innerHTML = safeHtml(`<strong>${safeText}</strong>`); container.appendChild(noticeCard); }
  }
  const mainWorkspace = document.createElement('div'); mainWorkspace.className = 'dashboard-workspace-60-40';
  const rightCol = document.createElement('div'); rightCol.className = 'workspace-col-main card';
  rightCol.innerHTML = safeHtml(`<h3 style="margin:0 0 .2rem;font-size:1rem">${lang === 'ar' ? 'اختر نوع المنشأة للتدريب' : 'Select Entity Type to Practice'}</h3><p style="margin:0 0 .75rem;color:var(--muted);font-size:.82rem">${lang === 'ar' ? 'اختر القطاع والشركة لبدء الدورة المحاسبية' : 'Pick a sector and company to start'}</p>`);
  const projGrid = document.createElement('div'); projGrid.className = 'grid-2';
  for (const opt of AVAILABLE_PROJECTS) {
    const isSelected = opt.path === state.selectedProjectPath;
    const optBtn = document.createElement('button');
    optBtn.className = `btn entity-select-card ${isSelected ? 'btn-primary is-selected' : ''}`;
    optBtn.style.cssText = 'min-height:58px;flex-direction:column;align-items:flex-start;text-align:start';
    optBtn.innerHTML = safeHtml(`<div style="display:flex;justify-content:space-between;width:100%;align-items:center"><span style="font-size:.75rem;opacity:.9">${opt.typeLabel[lang]}</span>${isSelected ? `<span style="font-size:.72rem;background:rgba(255,255,255,.22);padding:1px 7px;border-radius:999px">✓ ${lang === 'ar' ? 'محددة' : 'Selected'}</span>` : ''}</div><strong style="font-size:.88rem;margin-top:2px">${opt.title[lang]}</strong>`);
    optBtn.onclick = () => void switchProject(opt.path); projGrid.appendChild(optBtn);
  }
  rightCol.appendChild(projGrid);
  const safeTitle = formatSafeProjectTitle(state.project, lang);
  const coursePanel = document.createElement('div'); coursePanel.className = 'active-course-panel';
  coursePanel.innerHTML = safeHtml(`<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:.4rem"><h2 style="margin:0;font-size:1rem;color:var(--primary)">${safeTitle}</h2><span class="badge badge-info">${state.project.type.toUpperCase()} • ${state.project.currency.code} • v${state.project.version}</span></div><p style="color:var(--muted);margin:.35rem 0 .85rem;font-size:.84rem">${lang === 'ar' ? 'الفترة المالية:' : 'Fiscal Period:'} <bdi dir="ltr">${state.project.period.start}</bdi> → <bdi dir="ltr">${state.project.period.end}</bdi> (<bdi dir="ltr">${state.project.steps.length}</bdi> ${lang === 'ar' ? 'خطوة تطبيقية' : 'steps'})</p>`);
  const btnRow = document.createElement('div'); btnRow.style.cssText = 'display:flex;flex-wrap:wrap;gap:.65rem';
  const practiceBtn = document.createElement('button'); practiceBtn.className = 'btn btn-primary'; practiceBtn.style.cssText = 'min-height:46px;flex:1 1 210px';
  practiceBtn.textContent = `▶ ${t('startNewAttempt', lang)} (${t('modePractice', lang)})`; practiceBtn.onclick = () => { void startAttempt('practice').catch((err: unknown) => reportFailure(err, 'تعذر بدء التدريب.', 'Practice failed.')); };
  const examBtn = document.createElement('button'); examBtn.className = 'btn'; examBtn.style.cssText = 'min-height:46px;flex:1 1 200px';
  examBtn.textContent = `${t('startNewAttempt', lang)} (${t('modeExam', lang)})`; examBtn.onclick = () => { void startAttempt('exam').catch((err: unknown) => reportFailure(err, 'تعذر بدء الاختبار.', 'Exam failed.')); };
  btnRow.append(practiceBtn, examBtn); coursePanel.appendChild(btnRow); rightCol.appendChild(coursePanel);
  const leftCol = document.createElement('div'); leftCol.className = 'workspace-col-side';
  const bestByProject = new Map<string, number>();
  for (const attempt of state.allAttempts) { if (attempt.mode === 'exam' && attempt.status === 'completed' && attempt.finalScore !== null && attempt.rubricVersion!=='legacy-import-unverified') { const prev = bestByProject.get(attempt.projectId); if (prev === undefined || attempt.finalScore > prev) bestByProject.set(attempt.projectId, attempt.finalScore); } }
  const cnt = bestByProject.size;
  const avg = cnt >= 3 ? Math.round((Array.from(bestByProject.values()).reduce((s, v) => s + v, 0) / cnt) * 100) / 100 : null;
  const lvl = avg === null ? null : (avg >= 90 ? 'excellent' : avg >= 75 ? 'very_good' : avg >= 65 ? 'good' : avg >= 50 ? 'intermediate' : 'beginner') as ProficiencyLevel | null;
  const overallCard = document.createElement('div'); overallCard.className = 'card';
  overallCard.innerHTML = safeHtml(avg !== null && lvl ? `<span class="badge badge-success">${lang === 'ar' ? 'التقييم الذاتي الشامل (3 مشاريع)' : 'Overall Self-Assessment (3 Projects)'}</span><h3 style="margin:.5rem 0 .25rem">${lang === 'ar' ? 'المستوى التقديري:' : 'Estimated Level:'} ${getLevelName(lvl, lang)} (<bdi dir="ltr">${avg}%</bdi>)</h3><p style="margin:0;font-size:.82rem;color:var(--muted)">${lang === 'ar' ? 'تنويه: تقييم ذاتي تدريبي وليس شهادة مهنية.' : 'Note: Self-assessment only, not a formal certification.'}</p>` : `<div style="display:flex;justify-content:space-between;align-items:center"><span class="badge badge-info">${lang === 'ar' ? 'تقدم التقييم الشامل' : 'Overall Assessment Progress'}</span><strong style="font-size:.85rem;color:var(--primary)"><bdi dir="ltr">${cnt}/3</bdi></strong></div><p style="margin:.5rem 0 .6rem;font-size:.85rem;color:var(--muted)">${lang === 'ar' ? `أكملت ${cnt} من أصل 3 مشاريع مختلفة (خدمي، تجاري، صناعي) في وضع الاختبار.` : `Completed ${cnt} of 3 distinct projects in Exam mode.`}</p><div class="progress-track" style="margin:.4rem 0"><div class="progress-fill" style="width:${Math.round((Math.min(cnt,3)/3)*100)}%"></div></div><div style="display:flex;justify-content:space-between;font-size:.75rem;color:var(--muted);margin-top:.35rem"><span>${bestByProject.has('service-01') ? '✓' : '○'} ${lang === 'ar' ? 'الخدمي' : 'Service'}</span><span>${bestByProject.has('merchandising-01') ? '✓' : '○'} ${lang === 'ar' ? 'التجاري' : 'Commercial'}</span><span>${bestByProject.has('manufacturing-01') ? '✓' : '○'} ${lang === 'ar' ? 'الصناعي' : 'Manufacturing'}</span></div>`);
  leftCol.appendChild(overallCard);
  const examInProgress = state.activeAttempt?.mode === 'exam' || state.allAttempts.some((a) => a.mode === 'exam' && a.status === 'in_progress');
  if (!examInProgress) {
    const sectorCard = document.createElement('section'); sectorCard.className = 'card';
    sectorCard.innerHTML = safeHtml(`<h3 style="margin:0 0 .35rem;font-size:.95rem">${lang === 'ar' ? 'تدريب مستقل على القطاعات' : 'Standalone Sector Practice'}</h3><p style="margin:0 0 .85rem;font-size:.84rem;color:var(--muted)">${lang === 'ar' ? 'استكشف حالات المقاولات والمطاعم والفنادق والرعاية الصحية. لا تدخل هذه الممارسة في درجات الاختبار أو الجاهزية.' : 'Explore construction, restaurant, hotel and healthcare cases.'}</p>`);
    const sectorBtn = document.createElement('button'); sectorBtn.type = 'button'; sectorBtn.className = 'btn btn-outline-primary'; sectorBtn.style.cssText = 'min-height:44px;width:100%';
    sectorBtn.textContent = lang === 'ar' ? 'فتح حالات القطاعات ↗' : 'Open Sector Cases ↗'; sectorBtn.onclick = () => { state.activeView = 'sectors'; render(); };
    sectorCard.appendChild(sectorBtn); leftCol.appendChild(sectorCard);
  }
    const quickCard = document.createElement('section'); quickCard.className = 'card';
    quickCard.innerHTML = safeHtml(`<h3 style="margin:0 0 .45rem;font-size:.92rem">${lang === 'ar' ? 'وصول سريع للمختبرات' : 'Quick Lab Access'}</h3><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:.4rem"><button type="button" class="btn" style="min-height:38px;font-size:.76rem" data-quick-route="#practice">⚡ ${lang === 'ar' ? 'الميدان' : 'Practice'}</button><button type="button" class="btn" style="min-height:38px;font-size:.76rem" data-quick-route="#readiness">🎯 ${lang === 'ar' ? 'الجاهزية' : 'Readiness'}</button><button type="button" class="btn" style="min-height:38px;font-size:.76rem" data-quick-route="#archive">🗂️ ${lang === 'ar' ? 'الأرشيف' : 'Archive'}</button></div>`);
    quickCard.querySelectorAll<HTMLButtonElement>('[data-quick-route]').forEach(btn=>btn.addEventListener('click',()=>{location.hash=btn.dataset.quickRoute!;}));
    leftCol.appendChild(quickCard);
  mainWorkspace.append(rightCol, leftCol); container.appendChild(mainWorkspace);
  if (state.attempts.length > 0) {
    const historyCard = document.createElement('div'); historyCard.className = 'card'; historyCard.style.gridColumn = '1 / -1';
    historyCard.innerHTML = safeHtml(`<h3 style="margin-top:0">${lang === 'ar' ? 'سجل محاولات هذا المشروع' : 'Attempts for this Project'}</h3>`);
    for (const att of state.attempts) {
      const row = document.createElement('div'); row.style.cssText = 'display:flex;justify-content:space-between;align-items:center;padding:.75rem 0;border-bottom:1px solid var(--border)';
      const scoreBadge = att.finalScore !== null ? `<span class="badge badge-success"><bdi dir="ltr">${att.finalScore}%</bdi> (${getLevelLabel(att.finalScore, lang)})</span>` : `<span class="badge badge-info"><bdi dir="ltr">${att.answers.length}</bdi></span>`;
      const info = document.createElement('div'); info.innerHTML = safeHtml(`<strong>${att.mode === 'practice' ? t('modePractice', lang) : t('modeExam', lang)}</strong> • <small style="color:var(--muted)">${formatSafeAttemptMeta(att, lang)}</small> ${scoreBadge}`);
      const actBtn = document.createElement('button'); actBtn.className = 'btn'; actBtn.style.minHeight = '44px'; actBtn.textContent = att.status === 'in_progress' ? t('resumeAttempt', lang) : (lang === 'ar' ? 'مراجعة' : 'Review');
      actBtn.onclick = () => void resumeAttempt(att); row.append(info, actBtn); historyCard.appendChild(row);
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
  const finalScore = state.activeAttempt.finalScore ?? 0;

  const card = document.createElement('div');
  card.className = 'card';
  card.innerHTML = safeHtml(`
    <span class="badge badge-success">${lang === 'ar' ? 'اكتمل المشروع!' : 'Project Completed!'}</span>
    <h2 style="margin: 0.6rem 0;">${t('scoreLabel', lang)}: <bdi dir="ltr">${finalScore}%</bdi> — ${getLevelLabel(finalScore, lang)}</h2>
    <p style="color: var(--muted);">${formatSafeProjectTitle(state.project, lang)}</p>
    <p style="font-size:0.85rem; color:var(--muted);">
      ${lang === 'ar' ? 'هذه النتيجة تقييم ذاتي تدريبي وليست شهادة مهنية.' : 'This score is a self-assessment result, not a formal certificate.'}
    </p>
  `);

  const backBtn = document.createElement('button');
  backBtn.className = 'btn btn-primary';
  backBtn.style.minHeight = '44px';
  backBtn.textContent = lang === 'ar' ? 'العودة للوحة الرئيسية' : 'Back to Dashboard';
  backBtn.onclick = () => {
    clearAttemptForNavigation();
    render();
  };

  card.appendChild(backBtn);
  container.appendChild(card);
  return container;
}

function renderSetupBoard(lang: Lang): HTMLElement {
  const wrap = document.createElement('div');
  if (!state.project) return wrap;

  const groups: { id: AccountClass; key: UiKey }[] = [
    { id: 'asset', key: 'groupAsset' },
    { id: 'liability', key: 'groupLiability' },
    { id: 'equity', key: 'groupEquity' },
    { id: 'revenue', key: 'groupRevenue' },
    { id: 'expense', key: 'groupExpense' }
  ];

  for (const acc of state.project.accounts) {
    const current = state.setupDraft[acc.code] ?? {};
    const itemCard = document.createElement('div');
    itemCard.style.border = '1px solid var(--border)';
    itemCard.style.borderRadius = '8px';
    itemCard.style.padding = '0.85rem';
    itemCard.style.marginBottom = '0.75rem';
    itemCard.style.background = 'var(--surface)';

    const header = document.createElement('div');
    header.style.fontWeight = '700';
    header.style.marginBottom = '0.5rem';
    header.textContent = `${acc.code} — ${pickText(acc.name, lang)}`;
    itemCard.appendChild(header);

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
      btn.textContent = t(g.key, lang);
      btn.onclick = () => {
        state.setupDraft[acc.code] = { ...current, class: g.id };
        scheduleDraftSave();
        render();
      };
      groupRow.appendChild(btn);
    }
    itemCard.appendChild(groupRow);

    const sideRow = document.createElement('div');
    sideRow.style.display = 'flex';
    sideRow.style.gap = '0.5rem';

    for (const side of ['debit', 'credit'] as Side[]) {
      const sBtn = document.createElement('button');
      sBtn.type = 'button';
      sBtn.className = `btn ${current.normalSide === side ? 'btn-primary' : ''}`;
      sBtn.style.minHeight = '44px';
      sBtn.textContent = `${lang === 'ar' ? 'الطبيعة:' : 'Normal:'} ${t(side, lang)}`;
      sBtn.onclick = () => {
        state.setupDraft[acc.code] = { ...current, normalSide: side };
        scheduleDraftSave();
        render();
      };
      sideRow.appendChild(sBtn);
    }
    itemCard.appendChild(sideRow);
    wrap.appendChild(itemCard);
  }

  return wrap;
}

function renderJournalEditor(
  linesList: DraftLine[],
  lang: Lang,
  onMutate: () => void
): HTMLElement {
  const wrap = document.createElement('div');
  if (!state.project) return wrap;

  const table = document.createElement('table');
  table.className = 'journal-table';
  table.innerHTML = safeHtml(`
    <thead>
      <tr>
        <th style="width:45%">${t('account', lang)}</th>
        <th style="width:20%">${lang === 'ar' ? 'الطرف' : 'Side'}</th>
        <th style="width:25%">${t('amount', lang)} (${state.project.currency.code})</th>
        <th style="width:10%"></th>
      </tr>
    </thead>
  `);
  const tbody = document.createElement('tbody');

  const minorFactor = 10 ** state.project.currency.minorUnit;
  let totalDebitMinor = 0;
  let totalCreditMinor = 0;
  const validLines: JournalLine[] = [];

  linesList.forEach((line, idx) => {
    const val = parseMinor(line.amountMajor,Math.round(Math.log10(minorFactor)));
    if (line.account && line.side && val!==null && val>0) {
      const minor = val;
      if (line.side === 'debit') totalDebitMinor += minor;
      else totalCreditMinor += minor;
      validLines.push({ account: line.account, side: line.side, amount: minor });
    }

    const tr = document.createElement('tr');

    const tdAcc = document.createElement('td');
    tdAcc.dataset.label = t('account', lang);
    const selAcc = document.createElement('select');
    selAcc.style.minHeight = '44px';
    const emptyAccount = document.createElement('option');
    emptyAccount.value = '';
    emptyAccount.textContent = lang === 'ar' ? 'اختر حساباً' : 'Select an account';
    selAcc.appendChild(emptyAccount);
    for (const acc of state.project!.accounts) {
      const opt = document.createElement('option');
      opt.value = acc.code;
      opt.textContent = `${acc.code} - ${pickText(acc.name, lang)}`;
      if (acc.code === line.account) opt.selected = true;
      selAcc.appendChild(opt);
    }
    selAcc.onchange = () => {
      line.account = selAcc.value;
      onMutate();
    };
    tdAcc.appendChild(selAcc);

    const tdSide = document.createElement('td');
    tdSide.dataset.label = lang === 'ar' ? 'الطرف' : 'Side';
    const sideOptions = document.createElement('div');
    sideOptions.className = 'journal-side-options';
    sideOptions.style.display = 'flex';
    sideOptions.style.flexWrap = 'wrap';
    sideOptions.style.gap = '0.35rem';
    for (const s of ['debit', 'credit'] as Side[]) {
      const sideButton = document.createElement('button');
      sideButton.type = 'button';
      sideButton.className = `btn ${line.side === s ? 'btn-primary' : ''}`;
      sideButton.style.minHeight = '44px';
      sideButton.textContent = t(s, lang);
      sideButton.setAttribute('aria-pressed', String(line.side === s));
      sideButton.onclick = () => {
        line.side = s;
        onMutate();
      };
      sideOptions.appendChild(sideButton);
    }
    tdSide.appendChild(sideOptions);

    const tdAmt = document.createElement('td');
    tdAmt.dataset.label = t('amount', lang);
    const inpAmt = document.createElement('input');
    inpAmt.type = 'text';
    inpAmt.inputMode = 'decimal';
    inpAmt.min = '0';
    inpAmt.step = 'any';
    inpAmt.style.minHeight = '44px';
    inpAmt.value = line.amountMajor;
    inpAmt.placeholder = '0.000';
    inpAmt.oninput = () => {
      line.amountMajor = inpAmt.value;
      scheduleDraftSave(); updateTotals();
    };
    tdAmt.appendChild(inpAmt);

    const tdDel = document.createElement('td');
    if (linesList.length > 2) {
      const delBtn = document.createElement('button');
      delBtn.className = 'btn btn-danger';
      delBtn.style.minWidth = '44px';
      delBtn.style.minHeight = '44px';
      delBtn.textContent = '×';
      delBtn.onclick = () => {
        linesList.splice(idx, 1);
        onMutate();
      };
      tdDel.appendChild(delBtn);
    }

    tr.append(tdAcc, tdSide, tdAmt, tdDel);
    tbody.appendChild(tr);
  });

  table.appendChild(tbody);
  wrap.appendChild(table);

  const addLineBtn = document.createElement('button');
  addLineBtn.className = 'btn';
  addLineBtn.style.minHeight = '44px';
  addLineBtn.style.marginBottom = '1rem';
  addLineBtn.textContent = `+ ${t('addLine', lang)}`;
  addLineBtn.onclick = () => {
    linesList.push({
      account: '',
      side: '',
      amountMajor: ''
    });
    onMutate();
  };
  wrap.appendChild(addLineBtn);

  const totalsBar=document.createElement('div'); totalsBar.className='totals-bar'; totalsBar.setAttribute('aria-live','polite');
  const balanceHost=document.createElement('div');
  function updateTotals():void {
    if (!state.project) return;
    const valid:JournalLine[]=[];
    for(const line of linesList) {const value=parseMinor(line.amountMajor,state.project.currency.minorUnit); if(line.account&&line.side&&value!==null&&value>0) valid.push({account:line.account,side:line.side,amount:value});}
    const dr=valid.filter(l=>l.side==='debit').reduce((a,l)=>a+BigInt(l.amount),0n),cr=valid.filter(l=>l.side==='credit').reduce((a,l)=>a+BigInt(l.amount),0n);
    if(dr>BigInt(Number.MAX_SAFE_INTEGER)||cr>BigInt(Number.MAX_SAFE_INTEGER)) {totalsBar.textContent=lang==='ar'?'المبلغ كبير جداً':'Amount exceeds limits';balanceHost.replaceChildren();return;}
    const fmt=(v:bigint)=>formatMoney(Number(v),state.project!.currency.minorUnit,state.project!.currency.code,lang);
    totalsBar.textContent=t('debit',lang)+': '+fmt(dr)+' | '+t('credit',lang)+': '+fmt(cr)+' | '+(dr>0n&&dr===cr?t('balancedLabel',lang):t('unbalancedLabel',lang));
    balanceHost.replaceChildren(renderLiveBalanceWidget(valid,state.project.accounts,state.project.currency.minorUnit,state.project.currency.code,lang));
  }
  updateTotals(); wrap.append(totalsBar,balanceHost);return wrap;
}

function renderStatementsWorkspace(lang: Lang): HTMLElement {
  const placeholder = createSkeleton(lang === 'ar' ? 'جاري إعداد القوائم...' : 'Preparing statements...');
  void Promise.all([
    import('../domain/engine.js'),
    import('../domain/statements.js')
  ])
    .then(([engine, statements]) => {
      const workspace = renderStatementsWorkspaceContent(lang, engine, statements);
      placeholder.replaceWith(workspace);
    })
    .catch((error: unknown) => {
      console.error('Statement workspace failed to load', error);
      placeholder.replaceChildren();
      placeholder.setAttribute('aria-busy', 'false');
      placeholder.textContent =
        lang === 'ar'
          ? 'تعذر تحميل بيانات القوائم. أعد فتح هذه الخطوة.'
          : 'Statement data could not be loaded. Reopen this step.';
    });
  return placeholder;
}

function renderStatementsWorkspaceContent(
  lang: Lang,
  engine: typeof import('../domain/engine.js'),
  statements: typeof import('../domain/statements.js')
): HTMLElement {
  const wrap = document.createElement('div');
  if (!state.project) return wrap;

  const priorEntries = getPriorJournalEntries(state.currentStepIndex);
  const tb = engine.computeTrialBalance(state.project.accounts, priorEntries);
  const fs = statements.buildFinancialStatementsFromEntries(state.project.accounts, priorEntries);
  const minor = state.project.currency.minorUnit;
  const code = state.project.currency.code;

  const noteBox = document.createElement('div');
  noteBox.className = 'feedback-box';
  noteBox.style.marginBottom = '1rem';
  noteBox.innerHTML = safeHtml(`<strong>${statements.IFRS18_AND_SMES_NOTE[lang]}</strong>`);
  wrap.appendChild(noteBox);

  const summaryGrid = document.createElement('div');
  summaryGrid.className = 'grid-2';
  summaryGrid.style.marginBottom = '1rem';
  summaryGrid.innerHTML = safeHtml(`
    <div class="doc-box" style="margin:0;">
      <strong>${lang === 'ar' ? 'قائمة الربح أو الخسارة (IFRS 18)' : 'Statement of Profit or Loss (IFRS 18)'}</strong>
      <p style="margin:0.4rem 0 0; font-size:0.9rem;">
        ${lang === 'ar' ? 'ربح التشغيل:' : 'Operating Profit:'} <strong><bdi dir="ltr">${formatMoney(fs.incomeStatement.operatingProfit, minor, code, lang)}</bdi></strong><br/>
        ${lang === 'ar' ? 'الربح قبل التمويل والضرائب:' : 'Profit Before Financing & Tax:'} <strong><bdi dir="ltr">${formatMoney(fs.incomeStatement.profitBeforeFinancingAndTax, minor, code, lang)}</bdi></strong><br/>
        ${lang === 'ar' ? 'صافي الربح:' : 'Net Profit:'} <strong><bdi dir="ltr">${formatMoney(fs.incomeStatement.netIncome, minor, code, lang)}</bdi></strong>
      </p>
    </div>
    <div class="doc-box" style="margin:0;">
      <strong>${lang === 'ar' ? 'التدفقات النقدية (IAS 7 / IFRS 18) وحقوق الملكية' : 'Cash Flows (IAS 7 / IFRS 18) & Equity'}</strong>
      <p style="margin:0.4rem 0 0; font-size:0.88rem;">
        ${lang === 'ar' ? 'الربح التشغيلي:' : 'Operating Profit:'} <bdi dir="ltr">${formatMoney(fs.cashFlowStatement.indirect.operatingProfit, minor, code, lang)}</bdi><br/>
        ${lang === 'ar' ? '+ الإهلاك (غير نقدي):' : '+ Depreciation:'} <bdi dir="ltr">${formatMoney(fs.cashFlowStatement.indirect.nonCashDepreciation, minor, code, lang)}</bdi><br/>
        ${lang === 'ar' ? '± تغير رأس المال العامل:' : '± Working Capital Change:'} <bdi dir="ltr">${formatMoney(fs.cashFlowStatement.indirect.workingCapitalAdjustments, minor, code, lang)}</bdi>
        <small style="display:block; color:var(--muted);">
          (${lang === 'ar' ? 'ذمم:' : 'AR:'} <bdi dir="ltr">${formatMoney(fs.cashFlowStatement.indirect.workingCapitalDetails.receivablesChange, minor, code, lang)}</bdi> |
          ${lang === 'ar' ? 'مخزون:' : 'Inv:'} <bdi dir="ltr">${formatMoney(fs.cashFlowStatement.indirect.workingCapitalDetails.inventoryChange, minor, code, lang)}</bdi> |
          ${lang === 'ar' ? 'موردون:' : 'AP:'} <bdi dir="ltr">${formatMoney(fs.cashFlowStatement.indirect.workingCapitalDetails.payablesAndAccrualsChange, minor, code, lang)}</bdi>)
        </small>
        ${lang === 'ar' ? 'صافي التدفق التشغيلي:' : 'Net Operating Cash Flow:'} <strong><bdi dir="ltr">${formatMoney(fs.cashFlowStatement.indirect.operatingCashFlow, minor, code, lang)}</bdi></strong><br/>
        ${lang === 'ar' ? 'الاستثماري:' : 'Investing:'} <strong><bdi dir="ltr">${formatMoney(fs.cashFlowStatement.indirect.investingCashFlow, minor, code, lang)}</bdi></strong> |
        ${lang === 'ar' ? 'التمويلي:' : 'Financing:'} <strong><bdi dir="ltr">${formatMoney(fs.cashFlowStatement.indirect.financingCashFlow, minor, code, lang)}</bdi></strong><br/>
        ${lang === 'ar' ? 'حقوق الملكية الختامية:' : 'Ending Equity:'} <strong><bdi dir="ltr">${formatMoney(fs.equityStatement.endingTotalEquity, minor, code, lang)}</bdi></strong>
      </p>
    </div>
  `);
  wrap.appendChild(summaryGrid);

  const activeRows = tb.rows.filter((r) => r.account.fsLine !== 'income_summary');
  const bucketOptions: { id: StatementBucket; key: UiKey }[] = [
    { id: 'operating', key: 'bucketOperating' },
    { id: 'investing', key: 'bucketInvesting' },
    { id: 'financing', key: 'bucketFinancing' },
    { id: 'income_tax', key: 'bucketIncomeTax' },
    { id: 'discontinued', key: 'bucketDiscontinued' },
    { id: 'current_asset', key: 'bucketCurrentAsset' },
    { id: 'non_current_asset', key: 'bucketNonCurrentAsset' },
    { id: 'contra_asset', key: 'bucketContraAsset' },
    { id: 'current_liability', key: 'bucketCurrentLiability' },
    { id: 'non_current_liability', key: 'bucketNonCurrentLiability' },
    { id: 'equity', key: 'bucketEquity' }
  ];

  const classifyTitle = document.createElement('h4');
  classifyTitle.textContent =
    lang === 'ar'
      ? '1. صنّف أرصدة الحسابات في بنود IFRS 18 وقائمة المركز المالي:'
      : '1. Classify Account Balances into IFRS 18 & Balance Sheet Buckets:';
  wrap.appendChild(classifyTitle);

  let classifiedAssets = 0;
  let classifiedLiabEq = fs.incomeStatement.netIncome;

  for (const row of activeRows) {
    const acc = row.account;
    const netAmt =
      acc.normalSide === 'debit'
        ? row.netDebit - row.netCredit
        : row.netCredit - row.netDebit;
    const selectedBucket = state.statementBuckets[acc.code];

    if (selectedBucket === 'current_asset' || selectedBucket === 'non_current_asset') {
      classifiedAssets += netAmt;
    } else if (selectedBucket === 'contra_asset') {
      classifiedAssets -= netAmt;
    } else if (
      selectedBucket === 'current_liability' ||
      selectedBucket === 'non_current_liability' ||
      selectedBucket === 'equity'
    ) {
      classifiedLiabEq += acc.contra ? -netAmt : netAmt;
    }

    const card = document.createElement('div');
    card.style.border = '1px solid var(--border)';
    card.style.borderRadius = '8px';
    card.style.padding = '0.75rem';
    card.style.marginBottom = '0.6rem';
    card.style.background = 'var(--surface)';

    const top = document.createElement('div');
    top.style.display = 'flex';
    top.style.justifyContent = 'space-between';
    top.style.marginBottom = '0.45rem';
    top.innerHTML = safeHtml(`<strong>${acc.code} — ${pickText(acc.name, lang)}</strong><span><bdi dir="ltr">${formatMoney(netAmt, minor, code, lang)}</bdi></span>`);
    card.appendChild(top);

    const btnWrap = document.createElement('div');
    btnWrap.style.display = 'flex';
    btnWrap.style.flexWrap = 'wrap';
    btnWrap.style.gap = '0.35rem';

    for (const b of bucketOptions) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `btn ${selectedBucket === b.id ? 'btn-primary' : ''}`;
      btn.style.minHeight = '44px';
      btn.style.fontSize = '0.8rem';
      btn.textContent = t(b.key, lang);
      btn.onclick = () => {
        state.statementBuckets[acc.code] = b.id;
        scheduleDraftSave();
        render();
      };
      btnWrap.appendChild(btn);
    }

    card.appendChild(btnWrap);
    wrap.appendChild(card);
  }

  const eqBar = document.createElement('div');
  eqBar.className = 'totals-bar';
  const isEqBalanced = classifiedAssets === classifiedLiabEq;
  eqBar.innerHTML = safeHtml(`
    <span>${lang === 'ar' ? 'الأصول المصنفة:' : 'Classified Assets:'} <bdi dir="ltr">${formatMoney(classifiedAssets, minor, code, lang)}</bdi></span>
    <span>${lang === 'ar' ? 'الالتزامات + حقوق الملكية:' : 'Liabilities + Equity:'} <bdi dir="ltr">${formatMoney(classifiedLiabEq, minor, code, lang)}</bdi></span>
    <span class="badge ${isEqBalanced ? 'badge-success' : 'badge-danger'}">
      ${isEqBalanced ? t('balancedLabel', lang) : t('unbalancedLabel', lang)}
    </span>
  `);
  wrap.appendChild(eqBar);

  const caution = document.createElement('p');
  caution.style.fontSize = '0.85rem';
  caution.style.color = 'var(--warning)';
  caution.style.fontWeight = '600';
  caution.textContent = `⚠️ ${t('balanceCautionNote', lang)}`;
  wrap.appendChild(caution);

  const closeTitle = document.createElement('h4');
  closeTitle.textContent =
    lang === 'ar'
      ? '2. قيود الإقفال (إقفال الحسابات المؤقتة في ملخص الدخل 3900 ثم الأرباح المبقاة 3200):'
      : '2. Closing Entries (Close Temporary Accounts via Income Summary 3900 to Retained Earnings 3200):';
  wrap.appendChild(closeTitle);

  wrap.appendChild(
    renderJournalEditor(state.closingLines, lang, () => {
      scheduleDraftSave();
      render();
    })
  );
  return wrap;
}

function renderStepWorkspace(lang: Lang): HTMLElement {
  const container = document.createElement('div');
  container.className = 'container';
  if (!state.project || !state.activeAttempt) return container;

  const steps = getActiveSteps();
  if (state.activeAttempt.status==='completed' || state.currentStepIndex >= steps.length) {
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
  topMeta.innerHTML = safeHtml(`
    <span class="badge badge-info">${getStageLabel(step.stage, lang)}</span>
    <span style="font-size:0.85rem; color:var(--muted); font-weight:600;">
      ${lang === 'ar' ? 'الخطوة' : 'Step'} <bdi dir="ltr">${state.currentStepIndex + 1} / ${steps.length}</bdi>
    </span>
  `);

  const track = document.createElement('div');
  track.className = 'progress-track';
  track.innerHTML = safeHtml(`<div class="progress-fill" style="width:${pct}%"></div>`);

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
          : 'Stamped & Signed ✓'
        : lang === 'ar'
          ? 'بدون ختم ✗'
          : 'Missing Stamp ✗';
      const taxDisplay = doc.checks.taxNoApplicable
        ? doc.taxNumber ?? (lang === 'ar' ? 'غير مدرج' : 'Missing')
        : lang === 'ar'
          ? 'غير منطبق'
          : 'N/A';

      docBox.innerHTML = safeHtml(`
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem;">
          <strong>📄 ${pickText(doc.type, lang)} (<bdi dir="ltr">#${doc.number}</bdi>)</strong>
          <span class="badge badge-info">${t('trainingWatermark', lang)}</span>
        </div>
        <div class="doc-grid">
          <div class="doc-field"><span>${lang === 'ar' ? 'الجهة' : 'Party'}</span><strong>${pickText(doc.party, lang)}</strong></div>
          <div class="doc-field"><span>${lang === 'ar' ? 'التاريخ' : 'Date'}</span><strong><bdi dir="ltr">${doc.date}</bdi></strong></div>
          <div class="doc-field"><span>${t('amount', lang)}</span><strong><bdi dir="ltr">${formatMoney(doc.amount, state.project.currency.minorUnit, state.project.currency.code, lang)}</bdi></strong></div>
          <div class="doc-field"><span>${lang === 'ar' ? 'الختم الرسمي' : 'Official Stamp'}</span><strong>${stampText}</strong></div>
          <div class="doc-field"><span>${lang === 'ar' ? 'الرقم الضريبي' : 'Tax Number'}</span><strong><bdi dir="ltr">${taxDisplay}</bdi></strong></div>
        </div>
      `);
      card.appendChild(docBox);
    }
  }

  if (step.stage === 'setup') {
    card.appendChild(renderSetupBoard(lang));
  } else if (step.stage === 'statements') {
    card.appendChild(renderStatementsWorkspace(lang));
  } else if (step.stage === 'document') {
    const decisionWrap = document.createElement('div');
    decisionWrap.style.margin = '1rem 0';
    decisionWrap.innerHTML = safeHtml(`<label style="font-weight:600; display:block; margin-bottom:0.5rem;">${lang === 'ar' ? 'القرار المحاسبي للمستند:' : 'Document Decision:'}</label>`);

    const acceptBtn = document.createElement('button');
    acceptBtn.className = `btn ${state.docDecision === 'accept' ? 'btn-primary' : ''}`;
    acceptBtn.style.minHeight = '44px';
    acceptBtn.style.marginInlineEnd = '0.5rem';
    acceptBtn.textContent = lang === 'ar' ? 'قبول واعتماد المستند' : 'Accept Document';
    acceptBtn.onclick = () => {
      state.docDecision = 'accept';
      state.docReasons.clear();
      scheduleDraftSave();
      render();
    };

    const rejectBtn = document.createElement('button');
    rejectBtn.className = `btn ${state.docDecision === 'reject' ? 'btn-danger' : ''}`;
    rejectBtn.style.minHeight = '44px';
    rejectBtn.textContent = lang === 'ar' ? 'رفض المستند (بلا قيد)' : 'Reject Document (No Entry)';
    rejectBtn.onclick = () => {
      state.docDecision = 'reject';
      scheduleDraftSave();
      render();
    };

    decisionWrap.append(acceptBtn, rejectBtn);
    card.appendChild(decisionWrap);

    if (state.docDecision === 'reject') {
      const reasonsList: { code: RejectReasonCode; label: { ar: string; en: string } }[] = [
        { code: 'INVALID_DATE', label: { ar: 'تاريخ خارج الفترة المالية', en: 'Date outside fiscal period' } },
        { code: 'WRONG_RECIPIENT', label: { ar: 'المستند غير موجه باسم الشركة', en: 'Not addressed to the company' } },
        { code: 'MISSING_STAMP', label: { ar: 'نقص الختم أو الاعتماد الرسمي', en: 'Missing official stamp/signature' } },
        { code: 'INVALID_TAX_NO', label: { ar: 'الرقم الضريبي غير صحيح أو مفقود', en: 'Invalid or missing tax number' } }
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
          scheduleDraftSave();
        };

        lbl.append(cb, document.createTextNode(r.label[lang]));
        box.appendChild(lbl);
      }
      card.appendChild(box);
    }
  } else {
    card.appendChild(
      renderJournalEditor(state.draftLines, lang, () => {
        scheduleDraftSave();
        render();
      })
    );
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

  if (state.lastFeedback && state.lastFeedback.message.indexOf('غير متوازن') === -1 && state.lastFeedback.message.indexOf('unbalanced') === -1) {
    const nextBtn = document.createElement('button');
    nextBtn.className = 'btn';
    nextBtn.style.minHeight = '44px';
    nextBtn.textContent = t('nextStep', lang);
    nextBtn.onclick = () => goNextStep();
    actionRow.appendChild(nextBtn);
  }

  card.appendChild(actionRow);

  if (state.lastFeedback && state.activeAttempt.mode==='exam' && !state.activeAttempt.answers.some(a=>a.stepId===step.id)) {const n=document.createElement('p');n.setAttribute('role','alert');n.textContent=lang==='ar'?'تحقق من اكتمال صيغة الإجابة وتوازن القيد.':'Check response completeness and journal balance.';card.append(n);}
  if (state.lastFeedback && state.activeAttempt.mode==='practice') {
    const fb = document.createElement('div');
    fb.className = `feedback-box ${state.lastFeedback.passed ? 'success' : 'error'}`;
    fb.innerHTML = safeHtml(`
      <strong>${state.lastFeedback.message}</strong>
      ${state.activeAttempt.mode === 'practice' ? `<p style="margin:0.4rem 0 0;">${state.lastFeedback.why}</p>` : ''}
    `);
    card.appendChild(fb);
  }

  container.appendChild(card);
  return container;
}

function renderLazyRoute(route: LazyViewName, lang: Lang, root: HTMLElement): void {
  const placeholder = createSkeleton(lang === 'ar' ? 'جاري تحميل الوحدة...' : 'Loading module...');
  placeholder.classList.add('container');
  root.appendChild(placeholder);

  const toolRoutes: ActiveView[] = [
    'managerial', 'analysis', 'feasibility', 'assets', 'toolbox', 'treasury', 'trade', 'audit'
  ];
  const backTarget: ActiveView =
    toolRoutes.includes(route as ActiveView)
      ? 'erp'
      : route === 'library'
        ? 'reference'
        : route === 'readiness' ? 'dashboard'
          : 'dashboard';
  const close = () => {
    state.activeView = backTarget;
    render();
  };
  const loadView = async (): Promise<HTMLElement> => {
    switch (route) {
      case 'reference': {
        const view = await VIEW_REGISTRY.reference();
        return view.renderReferenceView(lang, close);
      }
      case 'archive': {
        const view = await VIEW_REGISTRY.archive();
        return view.renderArchiveLabView(lang, close);
      }
      case 'erp': {
        const view = await VIEW_REGISTRY.erp();
        return view.renderErpTaxZakatView(lang, close);
      }
      case 'packages': {
        const view = await VIEW_REGISTRY.packages();
        return view.renderPackagesManagerView(lang, state.allAttempts, close);
      }
      case 'about': {
        const view = await VIEW_REGISTRY.about();
        return view.renderAboutAndInstallView(
          lang,
          close,
          state.appConfig?.integrations,
          async () => {
            state.settings = await getSettings();
            applyDirection(state.settings.lang);
            state.allAttempts = await listAttempts();
            state.attempts = state.project
              ? state.allAttempts.filter((attempt) => attempt.projectId === state.project!.id)
              : [];
          }
        );
      }
      case 'managerial': {
        const view = await VIEW_REGISTRY.managerial();
        return view.renderManagerialView(lang, close);
      }
      case 'analysis': {
        const view = await VIEW_REGISTRY.analysis();
        return view.renderAnalysisView(lang, close);
      }
      case 'feasibility': {
        const view = await VIEW_REGISTRY.feasibility();
        return view.renderFeasibilityView(lang, close);
      }
      case 'assets': {
        const view = await VIEW_REGISTRY.assets();
        return view.renderAssetsView(lang, close);
      }
      case 'toolbox': {
        const view = await VIEW_REGISTRY.toolbox();
        return view.renderToolboxView(lang, close);
      }
      case 'treasury': {
        const view = await VIEW_REGISTRY.treasury();
        return view.renderTreasuryView(lang, close);
      }
      case 'trade': {
        const view = await VIEW_REGISTRY.trade();
        return view.renderTradeView(lang, close);
      }
      case 'audit': {
        const view = await VIEW_REGISTRY.audit();
        return view.renderAuditView(lang, close);
      }
      case 'readiness': {
        const view = await VIEW_REGISTRY.readiness();
        return view.renderReadinessView(lang, close, (category) => {
          try {
            const data = parseAdaptiveLearningData(
              localStorage.getItem('elemamacc-adaptive-learning-v1')
            );
            data.focusedCategory = category;
            localStorage.setItem(
              'elemamacc-adaptive-learning-v1',
              JSON.stringify(data)
            );
            state.activeView = 'dashboard';
            state.activeAttempt = null;
            void startAttempt('practice');
          } catch (error) {
            reportFailure(
              error,
              'تعذر بدء جلسة التقوية.',
              'The focused practice session could not start.'
            );
          }
        });
      }
      case 'cv': {
        const view = await VIEW_REGISTRY.cv();
        const wrap = document.createElement('div');
        wrap.className = 'container';
        const back = document.createElement('button');
        back.type = 'button';
        back.className = 'btn';
        back.style.marginBottom = '0.75rem';
        back.textContent = lang === 'ar' ? 'العودة للوحة الرئيسية' : 'Back to Dashboard';
        back.onclick = () => {
          if (location.hash === '#cv') {
            history.replaceState(null, '', '#dashboard');
          }
          close();
        };
        wrap.append(back, await view.renderCVView(lang));
        return wrap;
      }
      case 'library': {
        const view = await VIEW_REGISTRY.library();
        return view.renderLibraryView(lang, close);
      }
      case 'practice': {
        const view = await VIEW_REGISTRY.practice();
        return view.renderPracticeView(lang, close);
      }
      case 'chartLab': { const v = await VIEW_REGISTRY.chartLab(); return v.renderChartBuilderLabView(lang, close); }
      case 'officeAcademy': { const v = await VIEW_REGISTRY.officeAcademy(); return v.renderOfficeAcademyView(lang, close); }
      case 'sectors': {
        const view = await VIEW_REGISTRY.sectors();
        return view.renderSectorCasesView(lang, close);
      }
    }
  };

  void loadView()
    .then((view) => {
      if (state.activeView === route && placeholder.isConnected) {
        placeholder.replaceWith(view);
      }
    })
    .catch((err: unknown) => {
      if (state.activeView !== route) return;
      state.activeView = 'dashboard';
      state.error = null;
      render();
      reportFailure(
        err,
        'تعذر فتح هذه الوحدة. أُعيدت إلى التدريب.',
        'This module could not be opened. Returned to training.'
      );
    });
}

function renderBottomNavigation(lang: Lang): HTMLElement {
  const nav = document.createElement('nav');
  nav.className = 'bottom-navigation';
  nav.setAttribute('aria-label', lang === 'ar' ? 'التنقل الرئيسي' : 'Primary navigation');
  const tabs: {
    view: ActiveView;
    label: { ar: string; en: string };
    icon: string;
  }[] = [
    {
      view: 'dashboard',
      label: { ar: 'التدريب', en: 'Training' },
      icon: '<rect x="4" y="2" width="12" height="16" rx="2"/><path d="M7 5h6M7 9h1M10 9h1M13 9h.1M7 12h1M10 12h1M13 12h.1M7 15h1M10 15h4"/>'
    },
    {
      view: 'reference',
      label: { ar: 'الأكاديمية', en: 'Academy' },
      icon: '<path d="M5 3h12v14H5a2 2 0 0 0-2 2V5a2 2 0 0 1 2-2zM7 7h8M7 10h8M7 13h5"/>'
    },
    {
      view: 'erp',
      label: { ar: 'الأدوات', en: 'Tools' },
      icon: '<path d="M10 3v2M4 6h12M6 6l-3 6h6L6 6zM14 6l-3 6h6l-3-6zM10 14v3M6 17h8"/>'
    },
    {
      view: 'readiness', label: { ar: 'مساري', en: 'My Path' },
      icon: '<path d="M3 16l5-5 3 2 6-7M13 6h4v4"/>'
    }
  ];

  for (const tab of tabs) {
    const button = document.createElement('button');
    button.type = 'button';
    const toolsSelected =
      tab.view === 'erp' &&
      (state.activeView === 'managerial' ||
        state.activeView === 'analysis' ||
        state.activeView === 'feasibility' ||
        state.activeView === 'assets' ||
        state.activeView === 'toolbox' ||
        state.activeView === 'treasury' ||
        state.activeView === 'trade' ||
        state.activeView === 'audit' ||
        state.activeView === 'practice');
    const pathSelected =
      tab.view === 'readiness' && state.activeView === 'about';
    const academySelected = tab.view === 'reference' && (state.activeView === 'library' || state.activeView === 'chartLab' || state.activeView === 'officeAcademy');
    button.className = `bottom-navigation-tab ${state.activeView === tab.view || toolsSelected || pathSelected || academySelected ? 'is-active' : ''}`;
    button.setAttribute('aria-label', tab.label[lang]);
    button.setAttribute('aria-current', state.activeView === tab.view ? 'page' : 'false');
    button.innerHTML = safeHtml(`<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${tab.icon}</svg><span>${tab.label[lang]}</span>`);
    button.onclick = () => {
      state.activeView = tab.view;
      clearAttemptForNavigation();
      state.error = null;
      render();
    };
    nav.appendChild(button);
  }
  return nav;
}

export function render(): void {
  const app = document.getElementById('app');
  if (!app) return;
  const lang=state.settings.lang;
  const open=state.allAttempts.find(a=>a.mode==='exam'&&a.status==='in_progress');
  if(open) {state.activeView='dashboard';if(state.activeAttempt?.attemptId!==open.attemptId) state.activeAttempt=null;document.querySelectorAll<HTMLDialogElement>('dialog[open]').forEach(d=>{d.close();d.remove();});}
  let root=app.querySelector<HTMLElement>('#route-host');
  if(!root) {root=document.createElement('main');root.id='route-host';app.replaceChildren(renderHeader(lang),root,renderBottomNavigation(lang));app.removeAttribute('role');}
  const header=app.querySelector('header')!;
  const shellKey=lang+':'+document.documentElement.dataset.theme;
  if(app.dataset.shell!==shellKey){header.replaceWith(renderHeader(lang));app.dataset.shell=shellKey;}
  const navKey=lang+':'+state.activeView;
  if(app.dataset.nav!==navKey){app.querySelector('.bottom-navigation')?.replaceWith(renderBottomNavigation(lang));app.dataset.nav=navKey;}
  const search=app.querySelector<HTMLInputElement>('.header-search input'); if(search) search.disabled=Boolean(open);
  app.querySelectorAll<HTMLButtonElement>('.topbar-install').forEach(b=>b.disabled=Boolean(open));
  const currentHash = window.location.hash.slice(1);
  if (currentHash !== state.activeView) {
    const replace = !currentHash || !VALID_VIEWS.has(currentHash as ActiveView);
    window.history[replace ? 'replaceState' : 'pushState'](
      { route: state.activeView },
      '',
      `#${state.activeView}`
    );
  }
  root.replaceChildren();
  applyAuditAccessibility(root, lang);

  if (state.error) {
    const err = document.createElement('div');
    err.className = 'container';
    const message = document.createElement('div');
    message.className = 'card';
    message.style.color = 'var(--danger)';
    message.textContent = state.error;
    err.appendChild(message);
    root.appendChild(err);
      return;
  }

  if (state.activeView !== 'dashboard') {
    const examInProgress =
      state.activeAttempt?.mode === 'exam' ||
      state.allAttempts.some(
        (attempt) => attempt.mode === 'exam' && attempt.status === 'in_progress'
      );
    if (
      examInProgress && state.activeView !== 'packages' && state.activeView !== 'about'
    ) {
      const restricted = document.createElement('div');
      restricted.className = 'container';
      restricted.textContent =
        lang === 'ar'
          ? 'الأكاديمية ومساري مخفيان أثناء محاولة الاختبار.'
          : 'Academy and role-path content are hidden during an exam attempt.';
      root.append(restricted);
      return;
    }
    renderLazyRoute(state.activeView, lang, root);
    return;
  }

  if (state.loading) {
    const msg = document.createElement('div');
    msg.className = 'container';
    msg.textContent = lang === 'ar' ? 'جاري التحميل...' : 'Loading...';
    root.appendChild(msg);
    return;
  }

  if (open && !state.activeAttempt) {
    const card=document.createElement('div');card.className='container card';const b=document.createElement('button');b.className='btn btn-primary';b.textContent=lang==='ar'?'استئناف الاختبار المفتوح':'Resume open exam';b.onclick = ()=>void resumeAttempt(open);card.append(b);root.append(card);return;
  }
  if (state.activeAttempt) {
    root.appendChild(renderStepWorkspace(lang));
  } else {
    root.appendChild(renderDashboard(lang));
  }
}

export async function initApp(): Promise<void> {
  try {
    document.documentElement.dataset.theme =
      localStorage.getItem('elemamacc-theme') === 'dark' ? 'dark' : 'light';
    state.settings = await getSettings();
    applyDirection(state.settings.lang);
    const cfgRes = await refreshRuntimeConfig();
    state.appConfig = cfgRes.config;
    configureCloudflareAnalytics(
      state.appConfig.integrations.cloudflareAnalyticsToken
    );

    state.project = await loadVerifiedProject(state.selectedProjectPath);
    state.allAttempts = await loadAttemptsForProject(state.project);
    state.attempts = state.allAttempts.filter((a) => a.projectId === state.project!.id);
    state.loading = false;
  } catch (err) {
    state.loading = false;
    state.error = null;
    reportFailure(
      err,
      'تعذر بدء التطبيق. أعد تحميل الصفحة أو تحقق من الاتصال.',
      'The app could not start. Reload the page or check your connection.'
    );
  }
  const initialRoute = window.location.hash.slice(1) as ActiveView;
  if (VALID_VIEWS.has(initialRoute)) {
    state.activeView = initialRoute;
  }
  render();
  subscribeExamChanges(()=>{void listAttempts().then(attempts=>{state.allAttempts=attempts;if(attempts.some(a=>a.mode==='exam'&&a.status==='in_progress')) render();});});
  window.setInterval(()=>{if(state.activeAttempt?.mode==='exam'&&state.activeAttempt.status==='in_progress') void claimExam(state.activeAttempt.attemptId).catch(()=>{state.activeAttempt=null;render();});},15000);
  if (!state.error && !await hasOpenExam()) {
    void import('./components/welcomeTour.js')
      .then(({ showWelcomeTour }) => showWelcomeTour(state.settings.lang))
      .catch((error: unknown) =>
        reportFailure(error, 'تعذر تحميل جولة البداية.', 'The welcome tour could not be loaded.')
      );
  }
}

window.addEventListener('keydown', (e: KeyboardEvent) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    const searchEl = document.querySelector<HTMLInputElement>('.header-search input');
    if (searchEl) {
      e.preventDefault();
      searchEl.focus();
    }
  }
});






