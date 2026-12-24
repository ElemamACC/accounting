import type {
  AccountDef,
  DocumentDef,
  DocumentResponse,
  JournalExpected,
  JournalLine,
  JournalResponse,
  ProficiencyLevel,
  RejectReasonCode,
  SetupResponse,
  Stage,
  StepAnswer,
  StepDef
} from './types.js';

export const RUBRIC_VERSION = '2.0.0';

export const STAGE_WEIGHTS: Record<Stage, number> = {
  setup: 10,
  document: 15,
  journal: 35,
  adjustment: 20,
  statements: 20
};

export interface GradeFeedback {
  code:
    | 'CORRECT'
    | 'UNBALANCED_ENTRY'
    | 'EMPTY_ENTRY'
    | 'WRONG_ACCOUNT'
    | 'WRONG_SIDE'
    | 'WRONG_AMOUNT'
    | 'DOC_WRONG_DECISION'
    | 'DOC_WRONG_REASONS'
    | 'SETUP_WRONG_CLASS'
    | 'SETUP_WRONG_SIDE';
  detail?: string;
}

export interface GradeResult {
  score: number; // 0..100
  passed: boolean;
  feedback: GradeFeedback[];
}

export function normalizeJournalLines(lines: JournalLine[]): JournalLine[] {
  const grouped = new Map<string, number>();
  for (const line of lines) {
    if (line.amount <= 0) continue;
    const key = `${line.account}::${line.side}`;
    grouped.set(key, (grouped.get(key) ?? 0) + line.amount);
  }
  const normalized: JournalLine[] = [];
  for (const [key, amount] of grouped.entries()) {
    const [account, side] = key.split('::') as [string, 'debit' | 'credit'];
    normalized.push({ account, side, amount });
  }
  normalized.sort((a, b) => {
    if (a.side !== b.side) return a.side === 'debit' ? -1 : 1;
    if (a.account !== b.account) return a.account.localeCompare(b.account);
    return a.amount - b.amount;
  });
  return normalized;
}

export function isBalanced(lines: JournalLine[]): boolean {
  if (lines.length === 0) return false;
  let debit = 0;
  let credit = 0;
  for (const line of lines) {
    if (line.side === 'debit') debit += line.amount;
    else credit += line.amount;
  }
  return debit > 0 && debit === credit;
}

function gradeAgainstCandidate(userLines: JournalLine[], candidate: JournalExpected): GradeResult {
  const feedback: GradeFeedback[] = [];
  const normUser = normalizeJournalLines(userLines);
  const normExp = normalizeJournalLines(candidate.lines);

  if (normUser.length === 0) {
    return { score: 0, passed: false, feedback: [{ code: 'EMPTY_ENTRY' }] };
  }

  const balanced = isBalanced(normUser);
  if (!balanced) {
    feedback.push({ code: 'UNBALANCED_ENTRY' });
  }

  // Exact match check
  if (
    balanced &&
    normUser.length === normExp.length &&
    normUser.every(
      (u, idx) =>
        u.account === normExp[idx]!.account &&
        u.side === normExp[idx]!.side &&
        u.amount === normExp[idx]!.amount
    )
  ) {
    return { score: 100, passed: true, feedback: [{ code: 'CORRECT' }] };
  }

  // Partial scoring rubric:
  // 20 pts: balanced entry
  // 40 pts: accounts match
  // 20 pts: sides match
  // 20 pts: amounts match
  let score = balanced ? 20 : 0;

  const expAccounts = new Set(normExp.map((l) => l.account));
  const userAccounts = new Set(normUser.map((l) => l.account));
  let matchedAccounts = 0;
  for (const acc of expAccounts) {
    if (userAccounts.has(acc)) matchedAccounts++;
    else feedback.push({ code: 'WRONG_ACCOUNT', detail: acc });
  }
  score += Math.round((matchedAccounts / expAccounts.size) * 40);

  let matchedSides = 0;
  let matchedAmounts = 0;
  for (const expLine of normExp) {
    const sameAccLines = normUser.filter((u) => u.account === expLine.account);
    const sameSide = sameAccLines.find((u) => u.side === expLine.side);
    if (sameSide) {
      matchedSides++;
      if (sameSide.amount === expLine.amount) {
        matchedAmounts++;
      } else {
        feedback.push({ code: 'WRONG_AMOUNT', detail: expLine.account });
      }
    } else if (sameAccLines.length > 0) {
      feedback.push({ code: 'WRONG_SIDE', detail: expLine.account });
    }
  }

  score += Math.round((matchedSides / normExp.length) * 20);
  score += Math.round((matchedAmounts / normExp.length) * 20);

  return {
    score: Math.min(99, Math.max(0, score)),
    passed: false,
    feedback
  };
}

export function gradeJournalStep(step: StepDef, response: JournalResponse): GradeResult {
  const candidates = [step.expected, ...step.accept];
  let best: GradeResult | null = null;
  for (const candidate of candidates) {
    const res = gradeAgainstCandidate(response.lines, candidate);
    if (!best || res.score > best.score) {
      best = res;
    }
    if (best.score === 100) break;
  }
  return best ?? { score: 0, passed: false, feedback: [{ code: 'EMPTY_ENTRY' }] };
}

export function gradeDocumentStep(doc: DocumentDef, response: DocumentResponse): GradeResult {
  if (response.decision !== doc.expected) {
    return {
      score: 0,
      passed: false,
      feedback: [{ code: 'DOC_WRONG_DECISION' }]
    };
  }

  if (doc.expected === 'accept') {
    return {
      score: 100,
      passed: true,
      feedback: [{ code: 'CORRECT' }]
    };
  }

  const expSet = new Set<RejectReasonCode>(doc.rejectReasons);
  const userSet = new Set<RejectReasonCode>(response.reasons);

  if (expSet.size === userSet.size && [...expSet].every((r) => userSet.has(r))) {
    return {
      score: 100,
      passed: true,
      feedback: [{ code: 'CORRECT' }]
    };
  }

  let matched = 0;
  for (const r of expSet) {
    if (userSet.has(r)) matched++;
  }
  const extraPenalty = [...userSet].filter((r) => !expSet.has(r)).length;
  const raw = Math.round(((matched - extraPenalty * 0.5) / Math.max(1, expSet.size)) * 50) + 50;

  return {
    score: Math.min(95, Math.max(50, raw)),
    passed: false,
    feedback: [{ code: 'DOC_WRONG_REASONS' }]
  };
}

export function gradeSetupStep(accounts: AccountDef[], response: SetupResponse): GradeResult {
  if (accounts.length === 0) {
    return { score: 100, passed: true, feedback: [{ code: 'CORRECT' }] };
  }

  const userMap = new Map(response.classifications.map((c) => [c.code, c]));
  const feedback: GradeFeedback[] = [];
  let classMatches = 0;
  let sideMatches = 0;

  for (const acc of accounts) {
    const item = userMap.get(acc.code);
    if (!item) {
      feedback.push({ code: 'SETUP_WRONG_CLASS', detail: acc.code });
      continue;
    }
    if (item.class === acc.class) {
      classMatches++;
    } else {
      feedback.push({ code: 'SETUP_WRONG_CLASS', detail: acc.code });
    }
    if (item.normalSide === acc.normalSide) {
      sideMatches++;
    } else {
      feedback.push({ code: 'SETUP_WRONG_SIDE', detail: acc.code });
    }
  }

  if (classMatches === accounts.length && sideMatches === accounts.length) {
    return { score: 100, passed: true, feedback: [{ code: 'CORRECT' }] };
  }

  const score = Math.round(
    (classMatches / accounts.length) * 60 + (sideMatches / accounts.length) * 40
  );

  return {
    score: Math.min(99, Math.max(0, score)),
    passed: false,
    feedback
  };
}

export function computeWeightedAttemptScore(steps: StepDef[], answers: StepAnswer[]): number {
  if (steps.length === 0 || answers.length === 0) return 0;

  const answerMap = new Map<string, number>();
  for (const ans of answers) {
    answerMap.set(ans.stepId, ans.score);
  }

  const presentStages = new Set<Stage>(steps.map((s) => s.stage));
  let totalWeight = 0;
  for (const st of presentStages) {
    totalWeight += STAGE_WEIGHTS[st];
  }
  if (totalWeight <= 0) return 0;

  let weightedSum = 0;
  for (const stage of presentStages) {
    const stageSteps = steps.filter((s) => s.stage === stage);
    if (stageSteps.length === 0) continue;
    const stageAvg =
      stageSteps.reduce((sum, s) => sum + (answerMap.get(s.id) ?? 0), 0) / stageSteps.length;
    const normalizedWeight = STAGE_WEIGHTS[stage] / totalWeight;
    weightedSum += stageAvg * normalizedWeight;
  }

  return Math.round(weightedSum * 100) / 100;
}

export interface LedgerBalance {
  account: AccountDef;
  debitTotal: number;
  creditTotal: number;
  netDebit: number;
  netCredit: number;
}

export function computeTrialBalance(
  accounts: AccountDef[],
  entries: JournalLine[][]
): { rows: LedgerBalance[]; totalDebit: number; totalCredit: number; balanced: boolean } {
  const totals = new Map<string, { debit: number; credit: number }>();
  for (const acc of accounts) {
    totals.set(acc.code, { debit: 0, credit: 0 });
  }

  for (const entry of entries) {
    for (const line of entry) {
      const current = totals.get(line.account) ?? { debit: 0, credit: 0 };
      if (line.side === 'debit') current.debit += line.amount;
      else current.credit += line.amount;
      totals.set(line.account, current);
    }
  }

  const rows: LedgerBalance[] = [];
  let totalDebit = 0;
  let totalCredit = 0;

  for (const acc of accounts) {
    const t = totals.get(acc.code) ?? { debit: 0, credit: 0 };
    if (t.debit === 0 && t.credit === 0) continue;
    const diff = t.debit - t.credit;
    const netDebit = diff > 0 ? diff : 0;
    const netCredit = diff < 0 ? -diff : 0;
    totalDebit += netDebit;
    totalCredit += netCredit;
    rows.push({
      account: acc,
      debitTotal: t.debit,
      creditTotal: t.credit,
      netDebit,
      netCredit
    });
  }

  return {
    rows,
    totalDebit,
    totalCredit,
    balanced: totalDebit === totalCredit
  };
}

export interface FinancialStatements {
  operatingIncome: number;
  investingIncome: number;
  financingIncome: number;
  profitBeforeTax: number;
  incomeTaxExpense: number;
  netIncome: number;
  totalAssets: number;
  totalLiabilities: number;
  totalEquity: number;
  balanceSheetBalanced: boolean;
}

export function computeFinancialStatements(
  accounts: AccountDef[],
  entries: JournalLine[][]
): FinancialStatements {
  const tb = computeTrialBalance(accounts, entries);

  let operatingIncome = 0;
  let investingIncome = 0;
  let financingIncome = 0;
  let incomeTaxExpense = 0;

  let totalAssets = 0;
  let totalLiabilities = 0;
  let totalEquity = 0;

  for (const row of tb.rows) {
    const signedCreditNormal = row.netCredit - row.netDebit;
    const signedDebitNormal = row.netDebit - row.netCredit;

    if (row.account.class === 'revenue' || row.account.class === 'expense') {
      const cat = row.account.ifrs18Category;
      if (cat === 'operating') operatingIncome += signedCreditNormal;
      else if (cat === 'investing') investingIncome += signedCreditNormal;
      else if (cat === 'financing') financingIncome += signedCreditNormal;
      else if (cat === 'income_tax') incomeTaxExpense += signedDebitNormal;
    } else if (row.account.class === 'asset') {
      totalAssets += signedDebitNormal;
    } else if (row.account.class === 'liability') {
      totalLiabilities += signedCreditNormal;
    } else if (row.account.class === 'equity') {
      totalEquity += signedCreditNormal;
    }
  }

  const profitBeforeTax = operatingIncome + investingIncome + financingIncome;
  const netIncome = profitBeforeTax - incomeTaxExpense;
  const endingEquity = totalEquity + netIncome;

  return {
    operatingIncome,
    investingIncome,
    financingIncome,
    profitBeforeTax,
    incomeTaxExpense,
    netIncome,
    totalAssets,
    totalLiabilities,
    totalEquity: endingEquity,
    balanceSheetBalanced: totalAssets === totalLiabilities + endingEquity
  };
}

export function classifyProficiency(score: number): ProficiencyLevel {
  if (score >= 90) return 'excellent';
  if (score >= 75) return 'very_good';
  if (score >= 65) return 'good';
  if (score >= 50) return 'intermediate';
  return 'beginner';
}
