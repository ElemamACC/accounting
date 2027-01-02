export interface CompletedExam {
  projectId: string;
  projectVersion: string;
  status: 'in_progress' | 'completed';
  mode: 'practice' | 'exam';
  finalScore: number | null;
  completedAt: string;
}

export interface FirstExamScore {
  projectId: string;
  projectVersion: string;
  score: number;
  completedAt: string;
}

export interface ReadinessEvidence {
  firstExamScores: FirstExamScore[];
  completedSkillIds: string[];
  auditChallengePassed: boolean;
  liquidityDecisionsPassed: boolean;
}

export interface ReadinessStage {
  level: number;
  role: { ar: string; en: string };
  badge: { ar: string; en: string };
  unlocked: boolean;
  learningObjective: {
    goal: { ar: string; en: string };
    practicalImpact: { ar: string; en: string };
    passCriterion: { ar: string; en: string };
  };
}

export interface ReadinessResult {
  highestLevel: number;
  stages: ReadinessStage[];
  selfAssessmentDisclaimer: string;
  projectAverage: number | null;
}

const REQUIRED_PROJECTS = [
  'service-01',
  'merchandising-01',
  'manufacturing-01',
  'construction-01',
  'restaurant-01',
  'hotel-01',
  'healthcare-01',
  'customs-01',
  'concrete-01',
  'ecommerce-01','realestate-01','agriculture-01'
] as const;

const OBJECTIVES = [
  {
    role: { ar: 'مساعد محاسب', en: 'Accounting assistant' },
    badge: { ar: 'حارس الدفاتر', en: 'Bookkeeping guardian' },
    goal: { ar: 'صنّف معاملات الخدمات وافحص المستندات المؤيدة.', en: 'Classify service transactions and verify source documents.' },
    practicalImpact: { ar: 'أنشئ سجلات موثوقة وأدلة منظمة.', en: 'Build reliable records and organized evidence.' },
    passCriterion: { ar: 'الخدمي 75 فأكثر وإكمال مهارتي المستندات والأرشفة.', en: 'Service project score >=75 and document/archive skills complete.' }
  },
  {
    role: { ar: 'محاسب مخزون وذمم', en: 'Inventory and receivables accountant' },
    badge: { ar: 'ضابط المخزون والذمم', en: 'Inventory and receivables controller' },
    goal: { ar: 'طابق المخزون المستمر والذمم والحركة البنكية.', en: 'Reconcile perpetual inventory, receivables and bank activity.' },
    practicalImpact: { ar: 'اكتشف فروق الكميات والتحصيل والقطع.', en: 'Detect quantity, collection and cutoff differences.' },
    passCriterion: { ar: 'التجاري 75 فأكثر وإكمال الجرد المستمر والتسوية البنكية.', en: 'Commercial project score >=75 and perpetual inventory/bank reconciliation skills complete.' }
  },
  {
    role: { ar: 'محاسب عام وتكاليف', en: 'General and cost accountant' },
    badge: { ar: 'المحاسب العام الشامل', en: 'Comprehensive general accountant' },
    goal: { ar: 'طبّق التصنيع والرواتب وERP والضريبة والزكاة.', en: 'Apply manufacturing, payroll, ERP, tax and zakat workflows.' },
    practicalImpact: { ar: 'اربط السجلات التشغيلية بالإقفال والتقارير.', en: 'Connect operating records to close and reporting.' },
    passCriterion: { ar: 'الصناعي 75 فأكثر وإكمال مهارات ERP والضريبة والزكاة والرواتب.', en: 'Manufacturing project score >=75 and ERP/tax/zakat/payroll skills complete.' }
  },
  {
    role: { ar: 'متخصص قطاع', en: 'Sector specialist' },
    badge: { ar: 'خبير القطاع', en: 'Sector practice specialist' },
    goal: { ar: 'طبّق المفاهيم المحاسبية في حالة قطاعية.', en: 'Apply accounting concepts in one sector case.' },
    practicalImpact: { ar: 'فسّر المعاملات والمؤشرات الخاصة بالنشاط.', en: 'Interpret specialized sector transactions and measures.' },
    passCriterion: { ar: 'مشروع قطاعي واحد على الأقل بدرجة 75 فأكثر.', en: 'At least one sector project score >=75.' }
  },
  {
    role: { ar: 'مشرف حسابات', en: 'Accounting supervisor' },
    badge: { ar: 'المشرف المالي للتقييم الذاتي', en: 'Financial supervisor self-assessment' },
    goal: { ar: 'راجع المشاريع وتحدي التدقيق وقرارات السيولة.', en: 'Review complete project evidence, audit findings and liquidity decisions.' },
    practicalImpact: { ar: 'تدرّب على المراجعة والتصعيد خلال دورة التقارير.', en: 'Practice review and escalation across a reporting cycle.' },
    passCriterion: { ar: 'معدل أول محاولة للمشاريع التسعة 90 فأكثر واجتياز التدقيق والسيولة.', en: 'Twelve project first-attempt scores average >=90, audit challenge and liquidity decisions passed.' }
  }
] as const;

function compareVersions(first: string, second: string): number {
  const toParts = (version: string): number[] =>
    version.split('.').map((part) => Number.parseInt(part, 10) || 0);
  const firstParts = toParts(first);
  const secondParts = toParts(second);
  for (let index = 0; index < Math.max(firstParts.length, secondParts.length); index += 1) {
    const difference = (firstParts[index] ?? 0) - (secondParts[index] ?? 0);
    if (difference !== 0) return difference;
  }
  return 0;
}

export function getFirstCompletedExamScores(
  attempts: CompletedExam[],
  minimumMajorVersion = 2
): FirstExamScore[] {
  const completed = attempts
    .filter(
      (attempt) =>
        attempt.mode === 'exam' &&
        attempt.status === 'completed' &&
        Number.parseInt(attempt.projectVersion.split('.')[0] ?? '', 10) >= minimumMajorVersion &&
        attempt.finalScore !== null
    )
    .sort((a, b) => a.completedAt.localeCompare(b.completedAt));
  const seen = new Set<string>();
  const firstScores: FirstExamScore[] = [];
  for (const attempt of completed) {
    const key = `${attempt.projectId}@${attempt.projectVersion}`;
    if (seen.has(key)) continue;
    if (
      !Number.isFinite(attempt.finalScore) ||
      attempt.finalScore! < 0 ||
      attempt.finalScore! > 100
    ) {
      throw new RangeError('Completed exam score must be within 0..100.');
    }
    seen.add(key);
    firstScores.push({
      projectId: attempt.projectId,
      projectVersion: attempt.projectVersion,
      score: attempt.finalScore!,
      completedAt: attempt.completedAt
    });
  }
  return firstScores;
}

export function calculateReadiness(
  evidence: ReadinessEvidence
): ReadinessResult {
  const scoreByProject = new Map<string, number>();
  const scoreVersions = new Map<string, string>();
  for (const item of evidence.firstExamScores) {
    const currentVersion = scoreVersions.get(item.projectId);
    if (
      currentVersion === undefined ||
      compareVersions(item.projectVersion, currentVersion) > 0
    ) {
      scoreVersions.set(item.projectId, item.projectVersion);
      scoreByProject.set(item.projectId, item.score);
    }
  }
  const skills = new Set(evidence.completedSkillIds);
  const passed = (id: string): boolean => (scoreByProject.get(id) ?? 0) >= 75;
  const service = passed('service-01') &&
    skills.has('document-review') &&
    skills.has('archive');
  const commercial = service &&
    passed('merchandising-01') &&
    skills.has('perpetual-inventory') &&
    skills.has('bank-reconciliation');
  const manufacturing = commercial &&
    passed('manufacturing-01') &&
    skills.has('erp') &&
    skills.has('tax') &&
    skills.has('zakat') &&
    skills.has('payroll');
  const sector = manufacturing &&
    REQUIRED_PROJECTS.slice(3).some((projectId) => passed(projectId));
  const projectScores = REQUIRED_PROJECTS.map((projectId) =>
    scoreByProject.get(projectId)
  );
  const allSevenScored = projectScores.every(
    (score): score is number => score !== undefined
  );
  const projectAverage = allSevenScored
    ? projectScores.reduce((sum, score) => sum + score, 0) / REQUIRED_PROJECTS.length
    : null;
  const supervisor = sector &&
    projectAverage !== null &&
    projectAverage >= 90 &&
    evidence.auditChallengePassed &&
    evidence.liquidityDecisionsPassed;
  const unlocked = [service, commercial, manufacturing, sector, supervisor];
  const stages = OBJECTIVES.map((objective, index) => ({
    level: index + 1,
    role: objective.role,
    badge: objective.badge,
    unlocked: unlocked[index]!,
    learningObjective: {
      goal: objective.goal,
      practicalImpact: objective.practicalImpact,
      passCriterion: objective.passCriterion
    }
  }));
  const highestLevel = unlocked.reduce(
    (highest, isUnlocked, index) => (isUnlocked ? index + 1 : highest),
    0
  );
  return {
    highestLevel,
    stages,
    selfAssessmentDisclaimer:
      'Self-assessment only, not a certificate. A CFO position requires leadership and field experience.',
    projectAverage
  };
}