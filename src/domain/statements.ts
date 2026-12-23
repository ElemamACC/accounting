import type { AccountDef, JournalLine, ProjectPackage, StepAnswer } from './types.js';

export interface LedgerEntry {
  account: AccountDef;
  debit: number;
  credit: number;
  netBalance: number; // positive in normal side
}

export interface FinancialStatements {
  trialBalance: LedgerEntry[];
  totalTrialDebit: number;
  totalTrialCredit: number;
  incomeStatement: {
    operatingRevenue: number;
    operatingExpenses: number;
    operatingProfit: number;
    investingNet: number;
    financingNet: number;
    incomeTax: number;
    netIncome: number;
  };
  balanceSheet: {
    currentAssets: number;
    nonCurrentAssets: number;
    contraAssets: number;
    totalAssets: number;
    currentLiabilities: number;
    nonCurrentLiabilities: number;
    equityBeforeIncome: number;
    netIncome: number;
    totalLiabilitiesAndEquity: number;
    isBalanced: boolean;
  };
}

export function buildFinancialStatements(
  project: ProjectPackage,
  answers: StepAnswer[]
): FinancialStatements {
  const accountMap = new Map<string, AccountDef>();
  for (const acc of project.accounts) {
    accountMap.set(acc.code, acc);
  }

  const totals = new Map<string, { debit: number; credit: number }>();
  for (const acc of project.accounts) {
    totals.set(acc.code, { debit: 0, credit: 0 });
  }

  for (const ans of answers) {
    if (ans.response.kind !== 'journal') continue;
    for (const line of ans.response.lines) {
      const current = totals.get(line.account);
      if (!current) continue;
      if (line.side === 'debit') current.debit += line.amount;
      else current.credit += line.amount;
    }
  }

  const trialBalance: LedgerEntry[] = [];
  let totalTrialDebit = 0;
  let totalTrialCredit = 0;

  let operatingRevenue = 0;
  let operatingExpenses = 0;
  let investingNet = 0;
  let financingNet = 0;
  let incomeTax = 0;

  let currentAssets = 0;
  let nonCurrentAssets = 0;
  let contraAssets = 0;
  let currentLiabilities = 0;
  let nonCurrentLiabilities = 0;
  let equityBeforeIncome = 0;

  for (const acc of project.accounts) {
    const t = totals.get(acc.code) ?? { debit: 0, credit: 0 };
    if (t.debit === 0 && t.credit === 0) continue;

    const rawDiff = t.debit - t.credit;
    const tbDebit = rawDiff > 0 ? rawDiff : 0;
    const tbCredit = rawDiff < 0 ? -rawDiff : 0;
    totalTrialDebit += tbDebit;
    totalTrialCredit += tbCredit;

    const netBalance = acc.normalSide === 'debit' ? t.debit - t.credit : t.credit - t.debit;
    trialBalance.push({
      account: acc,
      debit: tbDebit,
      credit: tbCredit,
      netBalance
    });

    if (acc.class === 'revenue' || acc.class === 'expense') {
      const signedEffect = acc.class === 'revenue' ? netBalance : -netBalance;
      switch (acc.ifrs18Category) {
        case 'operating':
          if (acc.class === 'revenue') operatingRevenue += netBalance;
          else operatingExpenses += netBalance;
          break;
        case 'investing':
          investingNet += signedEffect;
          break;
        case 'financing':
          financingNet += signedEffect;
          break;
        case 'income_tax':
          incomeTax += acc.class === 'expense' ? netBalance : -netBalance;
          break;
        default:
          if (acc.class === 'revenue') operatingRevenue += netBalance;
          else operatingExpenses += netBalance;
      }
    } else {
      switch (acc.fsLine) {
        case 'current_asset':
          currentAssets += netBalance;
          break;
        case 'non_current_asset':
          nonCurrentAssets += netBalance;
          break;
        case 'contra_asset':
          contraAssets += netBalance;
          break;
        case 'current_liability':
          currentLiabilities += netBalance;
          break;
        case 'non_current_liability':
          nonCurrentLiabilities += netBalance;
          break;
        case 'equity':
          equityBeforeIncome += netBalance;
          break;
        default:
          break;
      }
    }
  }

  const operatingProfit = operatingRevenue - operatingExpenses;
  const netIncome = operatingProfit + investingNet + financingNet - incomeTax;
  const totalAssets = currentAssets + nonCurrentAssets - contraAssets;
  const totalLiabilitiesAndEquity =
    currentLiabilities + nonCurrentLiabilities + equityBeforeIncome + netIncome;

  return {
    trialBalance,
    totalTrialDebit,
    totalTrialCredit,
    incomeStatement: {
      operatingRevenue,
      operatingExpenses,
      operatingProfit,
      investingNet,
      financingNet,
      incomeTax,
      netIncome
    },
    balanceSheet: {
      currentAssets,
      nonCurrentAssets,
      contraAssets,
      totalAssets,
      currentLiabilities,
      nonCurrentLiabilities,
      equityBeforeIncome,
      netIncome,
      totalLiabilitiesAndEquity,
      isBalanced: totalAssets === totalLiabilitiesAndEquity
    }
  };
}
