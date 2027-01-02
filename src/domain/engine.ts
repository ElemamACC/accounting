import { sumMinor } from './money.js';
import type {
  AccountDef,
  AttemptRecord,
  DocumentDef,
  DocumentResponse,
  JournalExpected,
  JournalLine,
  JournalResponse,
  ProficiencyLevel,
  RejectReasonCode,
  SetupResponse,
  StatementBucket,
  StatementsResponse,
  StepDef,
  StepResponse
} from './types.js';

export const RUBRIC_VERSION = '4.0.0';

export const STAGE_WEIGHTS: Record<StepDef['stage'], number> = {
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
    | 'SETUP_WRONG_GROUP'
    | 'SETUP_WRONG_SIDE'
    | 'STMT_WRONG_BUCKET'
    | 'CLOSING_UNBALANCED'
    | 'CLOSING_INCOMPLETE';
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
    if (!Number.isSafeInteger(line.amount) || line.amount <= 0 || !line.account) throw new RangeError('Invalid journal line');
    const key = `${line.account}::${line.side}`;
    grouped.set(key, sumMinor(grouped.get(key) ?? 0, line.amount));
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
  let debit = 0n;
  let credit = 0n;
  for (const line of lines) {
    if (!Number.isSafeInteger(line.amount) || line.amount <= 0 || !line.account || !['debit','credit'].includes(line.side)) return false;
    if (line.side === 'debit') debit += BigInt(line.amount);
    else credit += BigInt(line.amount);
  }
  return debit > 0n && debit === credit && debit <= BigInt(Number.MAX_SAFE_INTEGER);
}

function gradeAgainstCandidate(userLines: JournalLine[], candidate: JournalExpected): GradeResult {
  const feedback: GradeFeedback[] = [];
  if (!isBalanced(userLines)) return { score: 0, passed: false, feedback: [{ code: userLines.length ? 'UNBALANCED_ENTRY' : 'EMPTY_ENTRY' }] };
  const normUser = normalizeJournalLines(userLines);
  const normExp = normalizeJournalLines(candidate.lines);

  if (normUser.length === 0) {
    return { score: 0, passed: false, feedback: [{ code: 'EMPTY_ENTRY' }] };
  }

  const balanced = isBalanced(normUser);
  if (!balanced) {
    feedback.push({ code: 'UNBALANCED_ENTRY' });
    return { score: 0, passed: false, feedback };
  }

  if (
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

  const n = Math.max(1, normExp.length);
  let matchedAccSide = 0;
  let matchedAll = 0;

  for (const expLine of normExp) {
    const sameAccSide = normUser.find(
      (u) => u.account === expLine.account && u.side === expLine.side
    );
    if (sameAccSide) {
      matchedAccSide++;
      if (sameAccSide.amount === expLine.amount) {
        matchedAll++;
      } else {
        feedback.push({ code: 'WRONG_AMOUNT', detail: expLine.account });
      }
    } else {
      const wrongSide = normUser.find((u) => u.account === expLine.account);
      if (wrongSide) {
        feedback.push({ code: 'WRONG_SIDE', detail: expLine.account });
      } else {
        feedback.push({ code: 'WRONG_ACCOUNT', detail: expLine.account });
      }
    }
  }

  const extraLines = Math.max(0, normUser.length - normExp.length);
  const rawScore =
    60 * (matchedAccSide / n) +
    40 * (matchedAll / n) -
    100 * (extraLines / n);

  const bounded = Math.min(99, Math.max(0, Math.round(rawScore)));
  return {
    score: bounded,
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
  const reasonRatio = Math.max(0, (matched - extraPenalty * 0.5) / Math.max(1, expSet.size));
  const score = Math.round(50 + reasonRatio * 50);

  return {
    score: Math.min(95, Math.max(50, score)),
    passed: false,
    feedback: [{ code: 'DOC_WRONG_REASONS' }]
  };
}

export function gradeSetupStep(accounts: AccountDef[], response: SetupResponse): GradeResult {
  if (accounts.length === 0) {
    return { score: 100, passed: true, feedback: [{ code: 'CORRECT' }] };
  }

  const feedback: GradeFeedback[] = [];
  const byCode = new Map(response.classifications.map((c) => [c.code, c]));

  let matchedGroup = 0;
  let matchedSide = 0;

  for (const acc of accounts) {
    const item = byCode.get(acc.code);
    if (!item) {
      feedback.push({ code: 'SETUP_WRONG_GROUP', detail: acc.code });
      continue;
    }
    if (item.class === acc.class) {
      matchedGroup++;
    } else {
      feedback.push({ code: 'SETUP_WRONG_GROUP', detail: acc.code });
    }
    if (item.normalSide === acc.normalSide) {
      matchedSide++;
    } else {
      feedback.push({ code: 'SETUP_WRONG_SIDE', detail: acc.code });
    }
  }

  const total = accounts.length;
  const raw = Math.round((matchedGroup / total) * 60 + (matchedSide / total) * 40);

  if (matchedGroup === total && matchedSide === total) {
    return { score: 100, passed: true, feedback: [{ code: 'CORRECT' }] };
  }

  return {
    score: Math.min(99, Math.max(0, raw)),
    passed: false,
    feedback
  };
}

export function expectedBucketForAccount(acc: AccountDef): StatementBucket {
  if (acc.class === 'revenue' || acc.class === 'expense') {
    if (
      acc.ifrs18Category === 'operating' ||
      acc.ifrs18Category === 'investing' ||
      acc.ifrs18Category === 'financing' ||
      acc.ifrs18Category === 'income_tax' ||
      acc.ifrs18Category === 'discontinued'
    ) {
      return acc.ifrs18Category;
    }
    return 'operating';
  }
  switch (acc.fsLine) {
    case 'current_asset':
      return 'current_asset';
    case 'non_current_asset':
      return 'non_current_asset';
    case 'contra_asset':
      return 'contra_asset';
    case 'current_liability':
      return 'current_liability';
    case 'non_current_liability':
      return 'non_current_liability';
    default:
      return 'equity';
  }
}

export function generateExpectedClosingLines(
  accounts: AccountDef[],
  entries: JournalLine[][],
  incomeSummaryCode = '3900',
  retainedEarningsCode = '3200'
): JournalLine[] {
  const tb = computeTrialBalance(accounts, entries);
  const lines: JournalLine[] = [];
  let totalRevClosed = 0;
  let totalExpClosed = 0;

  for (const row of tb.rows) {
    if (row.account.class === 'revenue') {
      const bal = row.netCredit - row.netDebit;
      if (bal > 0) {
        lines.push({ account: row.account.code, side: 'debit', amount: bal });
        totalRevClosed += bal;
      } else if (bal < 0) {
        lines.push({ account: row.account.code, side: 'credit', amount: -bal });
        totalExpClosed += -bal;
      }
    } else if (row.account.class === 'expense') {
      const bal = row.netDebit - row.netCredit;
      if (bal > 0) {
        lines.push({ account: row.account.code, side: 'credit', amount: bal });
        totalExpClosed += bal;
      } else if (bal < 0) {
        lines.push({ account: row.account.code, side: 'debit', amount: -bal });
        totalRevClosed += -bal;
      }
    }
  }

  if (totalRevClosed > 0) {
    lines.push({ account: incomeSummaryCode, side: 'credit', amount: totalRevClosed });
  }
  if (totalExpClosed > 0) {
    lines.push({ account: incomeSummaryCode, side: 'debit', amount: totalExpClosed });
  }

  const netIncome = totalRevClosed - totalExpClosed;
  if (netIncome > 0) {
    lines.push({ account: incomeSummaryCode, side: 'debit', amount: netIncome });
    lines.push({ account: retainedEarningsCode, side: 'credit', amount: netIncome });
  } else if (netIncome < 0) {
    lines.push({ account: retainedEarningsCode, side: 'debit', amount: -netIncome });
    lines.push({ account: incomeSummaryCode, side: 'credit', amount: -netIncome });
  }

  for (const row of tb.rows) {
    if (row.account.class === 'equity' && row.account.contra) {
      const bal = row.netDebit - row.netCredit;
      if (bal > 0) {
        lines.push({ account: retainedEarningsCode, side: 'debit', amount: bal });
        lines.push({ account: row.account.code, side: 'credit', amount: bal });
      }
    }
  }

  return lines;
}

export function gradeStatementsStep(
  accounts: AccountDef[],
  priorEntries: JournalLine[][],
  response: StatementsResponse,
  incomeSummaryCode = '3900',
  retainedEarningsCode = '3200'
): GradeResult {
  const feedback: GradeFeedback[] = [];
  const tb = computeTrialBalance(accounts, priorEntries);
  const activeAccounts = tb.rows
    .map((r) => r.account)
    .filter((a) => a.fsLine !== 'income_summary');

  const userBucketMap = new Map(response.classifications.map((c) => [c.code, c.bucket]));
  let matchedBuckets = 0;

  for (const acc of activeAccounts) {
    const expected = expectedBucketForAccount(acc);
    const chosen = userBucketMap.get(acc.code);
    if (chosen === expected) {
      matchedBuckets++;
    } else {
      feedback.push({ code: 'STMT_WRONG_BUCKET', detail: acc.code });
    }
  }

  const bucketScore =
    activeAccounts.length === 0 ? 50 : Math.round((matchedBuckets / activeAccounts.length) * 50);

  const expectedClosing = generateExpectedClosingLines(
    accounts,
    priorEntries,
    incomeSummaryCode,
    retainedEarningsCode
  );

  let closingScore = 0;
  if (expectedClosing.length === 0) {
    closingScore = 50;
  } else if (!isBalanced(response.closingLines) || response.closingLines.some(l => !accounts.some(a => a.code === l.account))) {
    feedback.push({ code: 'CLOSING_UNBALANCED' });
    closingScore = 0;
  } else {
    const postClosingTb = computeTrialBalance(accounts, [
      ...priorEntries,
      response.closingLines
    ]);
    const tempRemaining = postClosingTb.rows.filter(
      (r) =>
        (r.netDebit !== 0 || r.netCredit !== 0) &&
        (r.account.class === 'revenue' ||
          r.account.class === 'expense' ||
          r.account.fsLine === 'income_summary' ||
          (r.account.class === 'equity' && r.account.contra))
    );
    const normUser = normalizeJournalLines(response.closingLines);
    const normExp = normalizeJournalLines(expectedClosing);
    const exactClosing =
      normUser.length === normExp.length &&
      normUser.every(
        (u, i) =>
          u.account === normExp[i]!.account &&
          u.side === normExp[i]!.side &&
          u.amount === normExp[i]!.amount
      );

    if (exactClosing && tempRemaining.length === 0 && postClosingTb.balanced) {
      closingScore = 50;
    } else if (tempRemaining.length === 0 && postClosingTb.balanced) {
      const expectedPost = computeTrialBalance(accounts, priorEntries.concat([expectedClosing]));
      const expectedBalances = new Map(expectedPost.rows.map(r => [r.account.code, r.netDebit-r.netCredit]));
      const actual = new Map(postClosingTb.rows.map(r => [r.account.code,r.netDebit-r.netCredit]));
      closingScore = accounts.every(a => (actual.get(a.code) ?? 0) === (expectedBalances.get(a.code) ?? 0)) ? 45 : 20;
      if (closingScore === 20) feedback.push({code:'CLOSING_INCOMPLETE'});
    } else {
      feedback.push({ code: 'CLOSING_INCOMPLETE' });
      closingScore = 20;
    }
  }

  const totalScore = bucketScore + closingScore;
  if (totalScore === 100 && feedback.length === 0) {
    return { score: 100, passed: true, feedback: [{ code: 'CORRECT' }] };
  }

  return {
    score: Math.min(99, Math.max(0, totalScore)),
    passed: false,
    feedback
  };
}

export function computeWeightedAttemptScore(
  steps: StepDef[],
  answers: { stepId: string; score: number }[]
): number {
  if (steps.length === 0 || answers.length === 0) return 0;

  const scoreByStep = new Map<string, number>();
  for (const ans of answers) {
    scoreByStep.set(ans.stepId, ans.score);
  }

  const byStage = new Map<StepDef['stage'], StepDef[]>();
  for (const step of steps) {
    const list = byStage.get(step.stage) ?? [];
    list.push(step);
    byStage.set(step.stage, list);
  }

  let totalWeight = 0;
  let weightedSum = 0;
  for (const [stage, stageSteps] of byStage.entries()) {
    const weight = STAGE_WEIGHTS[stage];
    const stageAvg =
      stageSteps.reduce((sum, step) => sum + (scoreByStep.get(step.id) ?? 0), 0) /
      stageSteps.length;
    totalWeight += weight;
    weightedSum += stageAvg * weight;
  }

  if (totalWeight === 0) return 0;
  return Math.round((weightedSum / totalWeight) * 100) / 100;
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
      const current = totals.get(line.account);
      if (!current || !Number.isSafeInteger(line.amount) || line.amount <= 0 || !['debit','credit'].includes(line.side)) throw new RangeError('Unknown account or invalid amount');
      if (line.side === 'debit') current.debit = sumMinor(current.debit,line.amount);
      else current.credit = sumMinor(current.credit,line.amount);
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
    totalDebit = sumMinor(totalDebit,netDebit);
    totalCredit = sumMinor(totalCredit,netCredit);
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

export interface OverallProficiencySummary {
  eligible: boolean;
  completedDistinctProjects: number;
  requiredDistinctProjects: number;
  averageScore: number | null;
  level: ProficiencyLevel | null;
}

export function evaluateOverallProficiency(
  attempts: AttemptRecord[],
  requiredDistinctProjects = 3
): OverallProficiencySummary {
  const bestByProject = new Map<string, number>();

  for (const att of attempts) {
    if (att.mode !== 'exam' || att.status !== 'completed' || att.finalScore === null) {
      continue;
    }
    const prev = bestByProject.get(att.projectId);
    if (prev === undefined || att.finalScore > prev) {
      bestByProject.set(att.projectId, att.finalScore);
    }
  }

  const completedDistinctProjects = bestByProject.size;
  if (completedDistinctProjects < requiredDistinctProjects) {
    return {
      eligible: false,
      completedDistinctProjects,
      requiredDistinctProjects,
      averageScore: null,
      level: null
    };
  }

  const scores = Array.from(bestByProject.values());
  const avg =
    Math.round((scores.reduce((sum, s) => sum + s, 0) / scores.length) * 100) / 100;

  return {
    eligible: true,
    completedDistinctProjects,
    requiredDistinctProjects,
    averageScore: avg,
    level: classifyProficiency(avg)
  };
}

export function gradeStepResponse(
  step: StepDef,
  response: StepResponse,
  projectAccounts: AccountDef[],
  doc?: DocumentDef,
  priorEntries: JournalLine[][] = []
): GradeResult {
  if (response.kind === 'setup') {
    return gradeSetupStep(projectAccounts, response);
  }
  if (response.kind === 'document') {
    if (!doc) return { score: 0, passed: false, feedback: [{ code: 'DOC_WRONG_DECISION' }] };
    return gradeDocumentStep(doc, response);
  }
  if (response.kind === 'statements') {
    return gradeStatementsStep(projectAccounts, priorEntries, response);
  }
  return gradeJournalStep(step, response);
}