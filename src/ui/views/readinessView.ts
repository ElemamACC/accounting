import { safeHtml } from '../safeHtml.js';
import { openCertificateDialog } from '../components/certificateModal.js';
import { createProgressRing } from '../components/progressRing.js';
import '../print.css';
import {
  diagnoseWeaknesses,
  parseAdaptiveLearningData,
  suggestAdaptivePractice,
  type AssessmentErrorCode
} from '../../domain/adaptive.js';
import { getFirstCompletedExamScores, calculateReadiness } from '../../domain/readiness.js';
import {
  scoreSoloStage,
  SOLO_TRAINING_STAGES,
  validateTrainingAccountTree,
  type AccountKind,
  type TrainingAccount
} from '../../domain/training.js';
import type { AttemptRecord, Lang } from '../../domain/types.js';
import { listAttempts } from '../../storage/db.js';

interface LocalPathProgress {
  skillIds: string[];
  auditChallengePassed: boolean;
  liquidityDecisionsPassed: boolean;
  soloStageIds: string[];
}

interface RoleBlueprint {
  id: string;
  name: { ar: string; en: string };
  daily: { ar: string; en: string };
  weekly: { ar: string; en: string };
  monthly: { ar: string; en: string };
  yearly: { ar: string; en: string };
  kpis: { ar: string[]; en: string[] };
  documents: { ar: string; en: string };
}

const STORAGE_KEY = 'elemamacc-readiness-practice-v1';
const SKILLS = [
  ['document-review', { ar: 'مراجعة المستندات', en: 'Document review' }],
  ['archive', { ar: 'الأرشفة المحاسبية', en: 'Accounting archive' }],
  ['perpetual-inventory', { ar: 'الجرد المستمر', en: 'Perpetual inventory' }],
  ['bank-reconciliation', { ar: 'التسوية البنكية', en: 'Bank reconciliation' }],
  ['erp', { ar: 'سير عمل ERP', en: 'ERP workflow' }],
  ['tax', { ar: 'المطابقة الضريبية', en: 'Tax reconciliation' }],
  ['zakat', { ar: 'ورقة الزكاة التدريبية', en: 'Training zakat worksheet' }],
  ['payroll', { ar: 'الرواتب', en: 'Payroll' }]
] as const;

function readProgress(): LocalPathProgress {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return {
      skillIds: [],
      auditChallengePassed: false,
      liquidityDecisionsPassed: false,
      soloStageIds: []
    };
  }
  const parsed: unknown = JSON.parse(raw);
  if (
    typeof parsed !== 'object' ||
    parsed === null ||
    !('skillIds' in parsed) ||
    !Array.isArray(parsed.skillIds) ||
    !('auditChallengePassed' in parsed) ||
    typeof parsed.auditChallengePassed !== 'boolean' ||
    !('liquidityDecisionsPassed' in parsed) ||
    typeof parsed.liquidityDecisionsPassed !== 'boolean' ||
    !('soloStageIds' in parsed) ||
    !Array.isArray(parsed.soloStageIds)
  ) {
    throw new Error('Saved readiness practice data is invalid.');
  }
  return parsed as LocalPathProgress;
}

function saveProgress(progress: LocalPathProgress): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
}

function parseTrainingTree(value: unknown): TrainingAccount[] {
  if (!Array.isArray(value)) {
    throw new Error('Account tree must be a JSON array.');
  }
  const kinds = new Set<AccountKind>([
    'asset',
    'liability',
    'equity',
    'revenue',
    'expense'
  ]);
  for (const item of value) {
    if (
      typeof item !== 'object' ||
      item === null ||
      !('code' in item) ||
      typeof item.code !== 'string' ||
      !('parentCode' in item) ||
      !(item.parentCode === null || typeof item.parentCode === 'string') ||
      !('name' in item) ||
      typeof item.name !== 'string' ||
      !('kind' in item) ||
      typeof item.kind !== 'string' ||
      !kinds.has(item.kind as AccountKind)
    ) {
      throw new Error('Each account needs code, parentCode, name and a valid class.');
    }
  }
  return value as TrainingAccount[];
}

function toCompletedExam(attempt: AttemptRecord) {
  return {
    projectId: attempt.projectId,
    projectVersion: attempt.projectVersion,
    status: attempt.status,
    mode: attempt.mode,
    finalScore: attempt.finalScore,
    completedAt: attempt.updatedAt
  };
}

export async function renderReadinessView(
  lang: Lang,
  onBack: () => void,
  onFocusedPractice: (category: AssessmentErrorCode) => void
): Promise<HTMLElement> {
  const ar = lang === 'ar';
  const container = document.createElement('main');
  container.className = 'container';
  const back = document.createElement('button');
  back.className = 'btn';
  back.style.minHeight = '44px';
  back.textContent = ar ? 'العودة لمساري' : 'Back to my path';
  back.onclick = onBack;
  const title = document.createElement('h2');
  title.textContent = ar ? 'مساري والجاهزية المهنية' : 'My path & role readiness';
  const howTo = document.createElement('div'); howTo.className = 'feedback-box'; howTo.innerHTML = safeHtml(ar ? '<strong>🧭 كيف تبدأ في مساري والجاهزية:</strong> ① اجتز اختبارات المشاريع الأساسية والقطاعية بدرجة 75% فأكثر • ② وثّق مهاراتك العملية في القائمة أدناه • ③ اطبع شهادة الإتمام التدريبية الذاتية بصيغة PDF.' : '<strong>🧭 How to Start in My Path:</strong> ① Pass core & sector exams (>=75%) • ② Check off verified practical skills below • ③ Issue your self-assessment PDF certificate.'); container.append(back, title, howTo);

  const progressCard = document.createElement('section');
  progressCard.className = 'card';
  const errorMessage = document.createElement('p');
  errorMessage.setAttribute('role', 'alert');
  const pathSummary = document.createElement('div');
  const attempts = await listAttempts();
  let progress: LocalPathProgress;
  try {
    progress = readProgress();
  } catch (error) {
    progress = {
      skillIds: [],
      auditChallengePassed: false,
      liquidityDecisionsPassed: false,
      soloStageIds: []
    };
    errorMessage.textContent =
      error instanceof Error ? error.message : 'Unable to read local progress.';
  }

  const scoreRecords = getFirstCompletedExamScores(attempts.filter(a=>a.rubricVersion!=='legacy-import-unverified').map(toCompletedExam));
  let adaptive = parseAdaptiveLearningData(
    localStorage.getItem('elemamacc-adaptive-learning-v1')
  );
  function renderPathSummary(): void {
    const readiness = calculateReadiness({
      firstExamScores: scoreRecords,
      completedSkillIds: progress.skillIds,
      auditChallengePassed: progress.auditChallengePassed,
      liquidityDecisionsPassed: progress.liquidityDecisionsPassed
    });
    pathSummary.replaceChildren();
    const level = document.createElement('p');
    level.textContent = `${ar ? 'أعلى مستوى تقديري' : 'Highest estimated level'}: ${readiness.highestLevel}/5`;
    const disclaimer = document.createElement('p');
    disclaimer.textContent = ar
      ? 'تقييم ذاتي وليس شهادة، ومنصب CFO يتطلب خبرة قيادية وميدانية.'
      : readiness.selfAssessmentDisclaimer;
    const ringsGrid = document.createElement('div');
    ringsGrid.className = 'progress-rings-grid';
    const passedProjects = scoreRecords.filter((s) => s.score >= 75).length;
    ringsGrid.append(
      createProgressRing((readiness.highestLevel / 5) * 100, ar ? 'المستوى التقديري' : 'Estimated Level', `${readiness.highestLevel} / 5`, '#0f766e'),
      createProgressRing((progress.skillIds.length / SKILLS.length) * 100, ar ? 'المهارات الموثقة' : 'Verified Skills', `${progress.skillIds.length} / ${SKILLS.length}`, '#0284c7'),
      createProgressRing((passedProjects / 12) * 100, ar ? 'المشاريع المجتازة' : 'Passed Projects', `${passedProjects} / 12`, '#7c3aed')
    );
    const certBtn = document.createElement('button');
    certBtn.type = 'button';
    certBtn.className = 'btn btn-primary';
    certBtn.style.cssText = 'min-height:44px;margin:0.5rem 0;';
    certBtn.textContent = ar ? '🏅 إصدار شهادة إتمام تدريبية (PDF)' : '🏅 Issue Training Certificate (PDF)';
    certBtn.disabled=passedProjects<1||readiness.highestLevel<1;
    certBtn.onclick = () => openCertificateDialog(lang, passedProjects, readiness.highestLevel);
    pathSummary.append(ringsGrid, level, certBtn, disclaimer);
    for (const stage of readiness.stages) {
      const details = document.createElement('details');
      const summary = document.createElement('summary');
      summary.textContent = `${stage.unlocked ? '✓' : '○'} ${ar ? `المستوى ${stage.level}` : `Level ${stage.level}`}: ${stage.role[lang]} — ${stage.badge[lang]}`;
      const objective = document.createElement('p');
      objective.textContent = `${stage.learningObjective.goal[lang]} ${stage.learningObjective.practicalImpact[lang]} ${stage.learningObjective.passCriterion[lang]}`;
      details.append(summary, objective);
      pathSummary.appendChild(details);
    }
    const examScores = document.createElement('div');
    examScores.innerHTML = safeHtml(`<h3>${ar ? 'أول نتيجة اختبار مكتمل لكل مشروع وإصدار' : 'First completed exam score per project version'}</h3>`);
    if (scoreRecords.length === 0) {
      const empty = document.createElement('p');
      empty.textContent = ar
        ? 'لا توجد محاولات اختبار مكتملة مؤهلة بعد؛ التدريب المنفرد لا يدخل في الجاهزية.'
        : 'No eligible completed exams yet; solo practice does not count toward readiness.';
      examScores.appendChild(empty);
    } else {
      const list = document.createElement('ul');
      for (const score of scoreRecords) {
        const row = document.createElement('li');
        row.textContent = `${score.projectId} v${score.projectVersion}: ${score.score}%`;
        list.appendChild(row);
      }
      examScores.appendChild(list);
    }
    const heat=document.createElement('section');heat.className='grid-2';heat.setAttribute('aria-label',ar?'خريطة الإتقان':'Mastery heatmap');
    for (const id of ['service','merchandising','manufacturing','ecommerce','realestate','agriculture','construction','concrete','customs','restaurant','hotel','healthcare']){
      const records=scoreRecords.filter(x=>x.projectId===id+'-01');const latest=records.sort((a,b)=>b.projectVersion.localeCompare(a.projectVersion,undefined,{numeric:true}))[0];
      const cell=document.createElement('div');cell.className='card';cell.style.borderInlineStart='5px solid '+(!latest?'#94a3b8':latest.score>=80?'#15803d':latest.score>=50?'#b45309':'#b91c1c');cell.textContent=id+' — '+(latest?latest.score+'%':ar?'غير مقاس':'Not assessed');heat.append(cell);
    }
    pathSummary.appendChild(heat);
    pathSummary.appendChild(examScores);
  }
  renderPathSummary();

  const skillFieldset = document.createElement('fieldset');
  const skillLegend = document.createElement('legend');
  skillLegend.textContent = ar
    ? 'توثيق إكمال أنشطة المهارات (محلي على هذا الجهاز)'
    : 'Record completed skill activities (local to this device)';
  skillFieldset.appendChild(skillLegend);
  for (const [id, label] of SKILLS) {
    const wrapper = document.createElement('label');
    wrapper.style.display = 'flex';
    wrapper.style.alignItems = 'center';
    wrapper.style.gap = '0.5rem';
    wrapper.style.minHeight = '44px';
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = progress.skillIds.includes(id);
    checkbox.style.width = '1.25rem';
    checkbox.style.height = '1.25rem';
    checkbox.onchange = () => {
      progress.skillIds = checkbox.checked
        ? [...new Set([...progress.skillIds, id])]
        : progress.skillIds.filter((skillId) => skillId !== id);
      persistProgress();
    };
    const text = document.createElement('span');
    text.textContent = label[lang];
    wrapper.append(checkbox, text);
    skillFieldset.appendChild(wrapper);
  }
  for (const [key, label] of [
    ['auditChallengePassed', { ar: 'اجتزت تحدي التدقيق', en: 'Passed the audit challenge' }],
    ['liquidityDecisionsPassed', { ar: 'أكملت قرارات السيولة', en: 'Completed liquidity decisions' }]
  ] as const) {
    const wrapper = document.createElement('label');
    wrapper.style.display = 'flex';
    wrapper.style.alignItems = 'center';
    wrapper.style.gap = '0.5rem';
    wrapper.style.minHeight = '44px';
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = progress[key];
    checkbox.style.width = '1.25rem';
    checkbox.style.height = '1.25rem';
    checkbox.onchange = () => {
      progress[key] = checkbox.checked;
      persistProgress();
    };
    const text = document.createElement('span');
    text.textContent = label[lang];
    wrapper.append(checkbox, text);
    skillFieldset.appendChild(wrapper);
  }
  function persistProgress(): void {
    try {
      saveProgress(progress);
      errorMessage.textContent = '';
      renderPathSummary();
    } catch (error) {
      errorMessage.textContent =
        error instanceof Error ? error.message : 'Unable to save local progress.';
    }
  }
  progressCard.append(errorMessage, skillFieldset, pathSummary);
  container.appendChild(progressCard);

  const adaptiveCard = document.createElement('section');
  adaptiveCard.className = 'card';
  const adaptiveTitle = document.createElement('h3');
  adaptiveTitle.textContent = ar ? 'التشخيص والمسار التكيفي' : 'Weakness diagnosis & adaptive path';
  adaptiveCard.appendChild(adaptiveTitle);
  const adaptiveSummary = document.createElement('div');
  function renderAdaptiveSummary(): void {
    adaptiveSummary.replaceChildren();
    const masteryScores = Object.fromEntries(
      Object.entries(adaptive.mastery).map(([category, progress]) => [
        category,
        progress?.masteryPercent
      ])
    );
    const weaknesses = diagnoseWeaknesses(masteryScores);
    const suggestions = suggestAdaptivePractice(adaptive.sessions);
    const focused = document.createElement('p');
    focused.textContent = adaptive.focusedCategory
      ? `${ar ? 'جلسة التقوية الحالية' : 'Current focused session'}: ${adaptive.focusedCategory}`
      : ar
        ? 'لا توجد جلسة تقوية نشطة.'
        : 'No focused practice session is active.';
    adaptiveSummary.appendChild(focused);
    if (weaknesses.length > 0) {
      const diagnosis = document.createElement('p');
      diagnosis.textContent = `${ar ? 'نقاط دون إتقان 75%' : 'Skills below 75% mastery'}: ${weaknesses.map((item) => `${item.category} (${item.masteryPercent}%)`).join('، ')}`;
      adaptiveSummary.appendChild(diagnosis);
    }
    if (suggestions.length === 0) {
      const none = document.createElement('p');
      none.textContent = ar
        ? 'لا توجد فئة أخطاء متكررة مرتين في آخر خمس محاولات تدريب مكتملة.'
        : 'No error category has repeated twice in the last five completed practice attempts.';
      adaptiveSummary.appendChild(none);
    }
    for (const suggestion of suggestions) {
      const row = document.createElement('div');
      row.style.display = 'flex';
      row.style.flexWrap = 'wrap';
      row.style.alignItems = 'center';
      row.style.gap = '0.5rem';
      const reason = document.createElement('span');
      reason.textContent = `${suggestion.category}: ${ar ? `ظهر الخطأ في ${suggestion.recentOccurrences} محاولات تدريب من آخر خمس.` : suggestion.reason}`;
      const button = document.createElement('button');
      button.className = 'btn btn-primary';
      button.style.minHeight = '44px';
      button.textContent = ar ? 'ابدأ تقوية مركزة' : 'Start focused practice';
      button.onclick = () => {
        adaptive.focusedCategory = suggestion.category;
        try {
          localStorage.setItem(
            'elemamacc-adaptive-learning-v1',
            JSON.stringify(adaptive)
          );
          onFocusedPractice(suggestion.category);
        } catch (error) {
          errorMessage.textContent =
            error instanceof Error ? error.message : 'Unable to start focused practice.';
        }
      };
      row.append(reason, button);
      adaptiveSummary.appendChild(row);
    }
  }
  renderAdaptiveSummary();
  adaptiveCard.appendChild(adaptiveSummary);
  container.appendChild(adaptiveCard);

  const trainingCard = document.createElement('section');
  trainingCard.className = 'card';
  const trainingTitle = document.createElement('h3');
  trainingTitle.textContent = ar ? 'تدريب منفرد على شجرة الحسابات' : 'Standalone account-tree practice';
  trainingCard.appendChild(trainingTitle);
  for (const stage of SOLO_TRAINING_STAGES) {
    const details = document.createElement('details');
    const summary = document.createElement('summary');
    summary.textContent = stage.title[lang];
    const objective = document.createElement('p');
    objective.textContent = stage.objective[lang];
    details.append(summary, objective);
    if (stage.id === 'classification') {
      const questions: { account: string; answer: AccountKind }[] = [
        { account: ar ? 'النقد' : 'Cash', answer: 'asset' },
        { account: ar ? 'الدائنون' : 'Payables', answer: 'liability' },
        { account: ar ? 'رأس المال' : 'Capital', answer: 'equity' },
        { account: ar ? 'الإيرادات' : 'Revenue', answer: 'revenue' },
        { account: ar ? 'المرافق' : 'Utilities', answer: 'expense' }
      ];
      const inputs: HTMLSelectElement[] = [];
      for (const question of questions) {
        const label = document.createElement('label');
        label.style.display = 'grid';
        label.style.gap = '0.25rem';
        label.style.marginBlock = '0.5rem';
        label.textContent = question.account;
        const select = document.createElement('select');
        select.setAttribute('aria-label', question.account);
        for (const kind of ['asset', 'liability', 'equity', 'revenue', 'expense'] as const) {
          const option = document.createElement('option');
          option.value = kind;
          option.textContent = kind;
          select.appendChild(option);
        }
        inputs.push(select);
        label.appendChild(select);
        details.appendChild(label);
      }
      const result = document.createElement('p');
      const grade = document.createElement('button');
      grade.className = 'btn btn-primary';
      grade.style.minHeight = '44px';
      grade.textContent = ar ? 'تحقق من التصنيف' : 'Check classification';
      grade.onclick = () => {
        const correct = inputs.filter((input, index) => input.value === questions[index]!.answer).length;
        const score = scoreSoloStage(correct, questions.length);
        result.textContent = `${score.scorePercent}% — ${ar ? 'نتيجة التدريب لا تدخل في الجاهزية.' : 'Practice score does not affect readiness.'}`;
        if (score.scorePercent === 100) completeSoloStage(stage.id);
      };
      details.append(grade, result);
    } else if (stage.id === 'chart-building') {
      const textarea = document.createElement('textarea');
      textarea.setAttribute('aria-label', ar ? 'شجرة الحسابات بصيغة JSON' : 'Account tree in JSON');
      textarea.placeholder = '[{"code":"1000","parentCode":null,"name":"Assets","kind":"asset"}]';
      textarea.style.width = '100%';
      textarea.style.minHeight = '100px';
      const result = document.createElement('p');
      const grade = document.createElement('button');
      grade.className = 'btn btn-primary';
      grade.style.minHeight = '44px';
      grade.textContent = ar ? 'تحقق من الشجرة' : 'Validate tree';
      grade.onclick = () => {
        try {
          const parsed: unknown = JSON.parse(textarea.value);
          const trainingTree = parseTrainingTree(parsed);
          if (trainingTree.length < 3) {
            throw new Error(ar ? 'أدخل ثلاثة حسابات على الأقل.' : 'Enter at least three accounts.');
          }
          const tree = validateTrainingAccountTree(trainingTree);
          result.textContent = tree.valid ? (ar ? 'الشجرة صحيحة.' : 'The tree is valid.') : tree.errors.join(' ');
          if (tree.valid) completeSoloStage(stage.id);
        } catch (error) {
          result.textContent = error instanceof Error ? error.message : 'Invalid account tree.';
        }
      };
      details.append(textarea, grade, result);
    } else {
      const result = document.createElement('p');
      const grade = document.createElement('button');
      grade.className = 'btn btn-primary';
      grade.style.minHeight = '44px';
      grade.textContent = ar ? 'اكتشف أخطاء المثال' : 'Find example errors';
      grade.onclick = () => {
        const review = validateTrainingAccountTree([
          { code: '1', parentCode: null, name: 'Assets', kind: 'asset' },
          { code: '10', parentCode: '1', name: 'Cash', kind: 'asset' },
          { code: '10', parentCode: '1', name: 'Bank', kind: 'asset' },
          { code: '40', parentCode: '1', name: 'Revenue', kind: 'revenue' }
        ]);
        result.textContent = review.errors.join(' ');
        if (review.errors.length >= 2) completeSoloStage(stage.id);
      };
      details.append(grade, result);
    }
    trainingCard.appendChild(details);
  }
  function completeSoloStage(stageId: string): void {
    progress.soloStageIds = [...new Set([...progress.soloStageIds, stageId])];
    persistProgress();
  }
  const soloProgress = document.createElement('p');
  soloProgress.textContent = ar
    ? `مراحل التدريب المنفرد المكتملة: ${progress.soloStageIds.length}/3`
    : `Standalone stages completed: ${progress.soloStageIds.length}/3`;
  trainingCard.appendChild(soloProgress);
  container.appendChild(trainingCard);

  const response = await fetch('./library/role-blueprints.json');
  if (!response.ok) {
    throw new Error(`Failed to load role blueprints (${response.status}).`);
  }
  const blueprints = (await response.json()) as {
    cfoDisclaimer: { ar: string; en: string };
    roles: RoleBlueprint[];
  };
  const rolesCard = document.createElement('section');
  rolesCard.className = 'card';
  const rolesTitle = document.createElement('h3');
  rolesTitle.textContent = ar ? 'الأدوار الوظيفية والإرشادات التشغيلية' : 'Role blueprints & operating guidance';
  rolesCard.appendChild(rolesTitle);
  for (const role of blueprints.roles) {
    const details = document.createElement('details');
    const summary = document.createElement('summary');
    summary.textContent = role.name[lang];
    const table = document.createElement('table');
    table.className = 'journal-table';
    const entries = [
      [ar ? 'يومياً' : 'Daily', role.daily[lang]],
      [ar ? 'أسبوعياً' : 'Weekly', role.weekly[lang]],
      [ar ? 'شهرياً' : 'Monthly', role.monthly[lang]],
      [ar ? 'سنوياً' : 'Yearly', role.yearly[lang]],
      [ar ? 'المستندات' : 'Documents', role.documents[lang]],
      [ar ? 'مؤشرات الأداء' : 'KPIs', role.kpis[lang].join(' • ')]
    ];
    for (const [label, value] of entries) {
      const row = document.createElement('tr');
      const heading = document.createElement('th');
      heading.textContent = label!;
      const cell = document.createElement('td');
      cell.textContent = value!;
      row.append(heading, cell);
      table.appendChild(row);
    }
    details.append(summary, table);
    rolesCard.appendChild(details);
  }
  const disclaimer = document.createElement('p');
  disclaimer.textContent = blueprints.cfoDisclaimer[lang];
  rolesCard.appendChild(disclaimer);
  container.appendChild(rolesCard);
  return container;
}

