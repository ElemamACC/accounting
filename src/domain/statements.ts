import type { AccountDef, JournalLine, LocalizedText, ProjectPackage, StepAnswer } from './types.js';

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
    profitBeforeFinancingAndTax: number;
    financingNet: number;
    incomeTax: number;
    discontinuedNet: number;
    netIncome: number;
  };
  equityStatement: {
    openingCapital: number;
    netIncome: number;
    drawings: number;
    endingRetainedEarnings: number;
    endingTotalEquity: number;
  };
  cashFlowStatement: {
    direct: {
      operatingCashFlow: number;
      investingCashFlow: number;
      financingCashFlow: number;
      netCashChange: number;
      endingCash: number;
    };
    indirect: {
      operatingProfit: number;
      nonCashAdjustments: number;
      workingCapitalChanges: number;
      operatingCashFlow: number;
      investingCashFlow: number;
      financingCashFlow: number;
      netCashChange: number;
      endingCash: number;
    };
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

export const IFRS18_AND_SMES_NOTE: LocalizedText = {
  ar: 'تُعرض قائمة الربح أو الخسارة وفق معيار IFRS 18 (للفترات التي تبدأ في أو بعد 1 يناير 2027) وتبدأ التدفقات النقدية غير المباشرة من ربح التشغيل وفق تعديل IAS 7. تنبيه: معيار IFRS للمنشآت الصغيرة والمتوسطة (IFRS for SMEs) هو معيار مستقل ومنفصل.',
  en: 'Profit or Loss follows IFRS 18 (effective for periods beginning on or after 1 January 2027), and indirect cash flows start from Operating Profit per amended IAS 7. Note: IFRS for SMEs is a separate standalone standard.'
};

function isCashAccount(acc: AccountDef): boolean {
  if (acc.class !== 'asset' || acc.fsLine !== 'current_asset') return false;
  const text = `${acc.code} ${acc.name.en} ${acc.name.ar}`.toLowerCase();
  return (
    acc.code === '1010' ||
    acc.code === '1020' ||
    acc.code === '1110' && text.includes('cash') ||
    text.includes('cash') ||
    text.includes('bank') ||
    text.includes('نقدية') ||
    text.includes('صندوق') ||
    text.includes('مصرف') ||
    text.includes('بنك')
  );
}

export function buildFinancialStatementsFromEntries(
  accounts: AccountDef[],
  entries: JournalLine[][]
): FinancialStatements {
  const accountMap = new Map<string, AccountDef>();
  for (const acc of accounts) {
    accountMap.set(acc.code, acc);
  }

  const totals = new Map<string, { debit: number; credit: number }>();
  for (const acc of accounts) {
    totals.set(acc.code, { debit: 0, credit: 0 });
  }

  let directOperating = 0;
  let directInvesting = 0;
  let directFinancing = 0;

  for (const entry of entries) {
    let entryCashDelta = 0;
    const counterparts: AccountDef[] = [];

    for (const line of entry) {
      const acc = accountMap.get(line.account);
      if (!acc) continue;
      const current = totals.get(line.account)!;
      if (line.side === 'debit') current.debit += line.amount;
      else current.credit += line.amount;

      if (isCashAccount(acc)) {
        entryCashDelta += line.side === 'debit' ? line.amount : -line.amount;
      } else {
        counterparts.push(acc);
      }
    }

    if (entryCashDelta !== 0) {
      const hasNonCurrent = counterparts.some(
        (c) => c.fsLine === 'non_current_asset' || c.ifrs18Category === 'investing'
      );
      const hasFinancing = counterparts.some(
        (c) =>
          c.fsLine === 'equity' ||
          c.fsLine === 'non_current_liability' ||
          c.ifrs18Category === 'financing'
      );

      if (hasNonCurrent) {
        directInvesting += entryCashDelta;
      } else if (hasFinancing) {
        directFinancing += entryCashDelta;
      } else {
        directOperating += entryCashDelta;
      }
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
  let discontinuedNet = 0;

  let currentAssets = 0;
  let nonCurrentAssets = 0;
  let contraAssets = 0;
  let currentLiabilities = 0;
  let nonCurrentLiabilities = 0;
  let capitalBalance = 0;
  let drawingsBalance = 0;
  let retainedEarningsBeforeIncome = 0;
  let endingCash = 0;

  let nonCashAdjustments = 0;
  let workingCapitalChanges = 0;

  for (const acc of accounts) {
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
        case 'discontinued':
          discontinuedNet += signedEffect;
          break;
        default:
          if (acc.class === 'revenue') operatingRevenue += netBalance;
          else operatingExpenses += netBalance;
      }
    } else {
      switch (acc.fsLine) {
        case 'current_asset':
          currentAssets += netBalance;
          if (isCashAccount(acc)) {
            endingCash += netBalance;
          } else {
            workingCapitalChanges -= netBalance;
          }
          break;
        case 'non_current_asset':
          nonCurrentAssets += netBalance;
          break;
        case 'contra_asset':
          contraAssets += netBalance;
          nonCashAdjustments += netBalance;
          break;
        case 'current_liability':
          currentLiabilities += netBalance;
          workingCapitalChanges += netBalance;
          break;
        case 'non_current_liability':
          nonCurrentLiabilities += netBalance;
          break;
        case 'equity':
          if (acc.contra || acc.normalSide === 'debit') {
            drawingsBalance += netBalance;
          } else if (acc.code === '3200') {
            retainedEarningsBeforeIncome += netBalance;
          } else {
            capitalBalance += netBalance;
          }
          break;
        default:
          break;
      }
    }
  }

  const operatingProfit = operatingRevenue - operatingExpenses;
  const profitBeforeFinancingAndTax = operatingProfit + investingNet;
  const netIncome = profitBeforeFinancingAndTax + financingNet - incomeTax + discontinuedNet;

  const equityBeforeIncome = capitalBalance + retainedEarningsBeforeIncome - drawingsBalance;
  const endingRetainedEarnings = retainedEarningsBeforeIncome + netIncome - drawingsBalance;
  const endingTotalEquity = capitalBalance + endingRetainedEarnings;

  const totalAssets = currentAssets + nonCurrentAssets - contraAssets;
  const totalLiabilitiesAndEquity =
    currentLiabilities + nonCurrentLiabilities + endingTotalEquity;

  const indirectOperatingCashFlow = operatingProfit + nonCashAdjustments + workingCapitalChanges;
  const directNetCash = directOperating + directInvesting + directFinancing;
  const indirectNetCash = indirectOperatingCashFlow + directInvesting + directFinancing;

  return {
    trialBalance,
    totalTrialDebit,
    totalTrialCredit,
    incomeStatement: {
      operatingRevenue,
      operatingExpenses,
      operatingProfit,
      investingNet,
      profitBeforeFinancingAndTax,
      financingNet,
      incomeTax,
      discontinuedNet,
      netIncome
    },
    equityStatement: {
      openingCapital: capitalBalance,
      netIncome,
      drawings: drawingsBalance,
      endingRetainedEarnings,
      endingTotalEquity
    },
    cashFlowStatement: {
      direct: {
        operatingCashFlow: directOperating,
        investingCashFlow: directInvesting,
        financingCashFlow: directFinancing,
        netCashChange: directNetCash,
        endingCash
      },
      indirect: {
        operatingProfit,
        nonCashAdjustments,
        workingCapitalChanges,
        operatingCashFlow: indirectOperatingCashFlow,
        investingCashFlow: directInvesting,
        financingCashFlow: directFinancing,
        netCashChange: indirectNetCash,
        endingCash
      }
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

export function buildFinancialStatements(
  project: ProjectPackage,
  answers: StepAnswer[]
): FinancialStatements {
  const entries: JournalLine[][] = [];
  for (const ans of answers) {
    if (ans.response.kind === 'journal') {
      entries.push(ans.response.lines);
    }
  }
  return buildFinancialStatementsFromEntries(project.accounts, entries);
}
