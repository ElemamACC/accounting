export type AccountKind = 'asset' | 'liability' | 'equity' | 'revenue' | 'expense';

export interface TrainingAccount {
  code: string;
  parentCode: string | null;
  name: string;
  kind: AccountKind;
}

export const SOLO_TRAINING_STAGES = [
  {
    id: 'classification',
    title: { ar: 'تصنيف الحسابات', en: 'Account classification' },
    objective: { ar: 'ميّز الأصول والالتزامات وحقوق الملكية والإيرادات والمصروفات.', en: 'Distinguish assets, liabilities, equity, revenue and expenses.' }
  },
  {
    id: 'chart-building',
    title: { ar: 'بناء شجرة الحسابات وترقيمها', en: 'Build and number an account tree' },
    objective: { ar: 'أنشئ مستويات وترقيمات مناسبة لاحتياج المنشأة؛ IFRS لا يفرض ترقيم الحسابات.', en: 'Design levels and numbering for the entity; IFRS does not prescribe account codes.' }
  },
  {
    id: 'chart-review',
    title: { ar: 'اكتشاف أخطاء التبويب', en: 'Detect classification errors' },
    objective: { ar: 'اكتشف تكرار الرموز والحسابات في أب غير مناسب.', en: 'Detect duplicate codes and accounts placed under an unsuitable parent.' }
  }
] as const;

export function validateTrainingAccountTree(
  accounts: TrainingAccount[]
): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  const byCode = new Map<string, TrainingAccount>();
  for (const account of accounts) {
    if (!account.code.trim() || !account.name.trim()) {
      errors.push('Account code and name are required.');
      continue;
    }
    if (byCode.has(account.code)) errors.push(`Duplicate account code: ${account.code}`);
    byCode.set(account.code, account);
  }
  for (const account of accounts) {
    if (account.parentCode === null) continue;
    const parent = byCode.get(account.parentCode);
    if (!parent) {
      errors.push(`Missing parent account: ${account.parentCode}`);
      continue;
    }
    if (parent.kind !== account.kind) {
      errors.push(`Account ${account.code} is under a parent with a different class.`);
    }
  }
  return { valid: errors.length === 0, errors };
}

export function scoreSoloStage(
  correctAnswers: number,
  totalQuestions: number
): { scorePercent: number; affectsReadiness: false } {
  if (
    !Number.isSafeInteger(correctAnswers) ||
    !Number.isSafeInteger(totalQuestions) ||
    totalQuestions <= 0 ||
    correctAnswers < 0 ||
    correctAnswers > totalQuestions
  ) {
    throw new RangeError('Solo stage scores must be valid whole numbers.');
  }
  return {
    scorePercent: Math.round((correctAnswers / totalQuestions) * 100),
    affectsReadiness: false
  };
}
