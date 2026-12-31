import type { AccountDef, JournalLine, ProjectPackage, StepAnswer } from './types.js';
import { computeTrialBalance } from './engine.js';

export const IFRS18_AND_SMES_NOTE = {
  ar: 'تُعدّ قائمة الربح أو الخسارة وفق معيار IFRS 18 (الساري للفترات التي تبدأ في أو بعد 1 يناير 2027)، مع التنويه بأن معيار IFRS للمنشآت الصغيرة والمتوسطة (IFRS for SMEs) معيار مستقل ومنفصل.',
  en: 'The Statement of Profit or Loss is prepared under IFRS 18 (effective for annual periods beginning on or after 1 January 2027). Note that IFRS for SMEs is a separate, standalone standard.'
} as const;

export interface LedgerEntry {
  account: AccountDef;
  debit: number;
  credit: number;
  netBalance: number;
}

export interface FullFinancialStatements {
  trialBalance: LedgerEntry[];
  totalTrialDebit: number;
  totalTrialCredit: number;
  incomeStatement: {
    operatingRevenue: number;
    operatingExpenses: number;
    operatingProfit: number;
    investingNet: number;
    financingNet: number;
    profitBeforeFinancingAndTax: number;
    incomeTax: number;
    discontinuedNet: number;
    netIncome: number;
  };
  balanceSheet: {
    currentAssets: number;
    nonCurrentAssets: number;
    contraAssets: number;
    totalAssets: number;
    currentLiabilities: number;
    nonCurrentLiabilities: number;
    openingEquity: number;
    drawings: number;
    netIncome: number;
    endingEquity: number;
    totalLiabilitiesAndEquity: number;
    isBalanced: boolean;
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
      operatingCashInflows: number;
      operatingCashOutflows: number;
      operatingCashFlow: number;
      investingCashFlow: number;
      financingCashFlow: number;
      netCashChange: number;
    };
    indirect: {
      operatingProfit: number;
      nonCashDepreciation: number;
      workingCapitalAdjustments: number;
      workingCapitalDetails: {
        receivablesChange: number;
        inventoryChange: number;
        prepaymentsChange: number;
        payablesAndAccrualsChange: number;
        unearnedRevenueChange: number;
      };
      operatingCashFlow: number;
      investingCashFlow: number;
      financingCashFlow: number;
      netCashChange: number;
    };
  };
}

export function buildFinancialStatementsFromEntries(
  accounts: AccountDef[],
  entries: JournalLine[][]
): FullFinancialStatements {
  const tb = computeTrialBalance(accounts, entries);
  const accMap = new Map<string, AccountDef>(accounts.map((a) => [a.code, a]));

  const trialBalance: LedgerEntry[] = [];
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
  let openingCapital = 0;
  let existingRetainedEarnings = 0;
  let drawings = 0;
  let nonCashDepreciation = 0;

  for (const row of tb.rows) {
    const acc = row.account;
    const netBalance =
      acc.normalSide === 'debit'
        ? row.netDebit - row.netCredit
        : row.netCredit - row.netDebit;

    trialBalance.push({
      account: acc,
      debit: row.netDebit,
      credit: row.netCredit,
      netBalance
    });

    if (acc.class === 'revenue' || acc.class === 'expense') {
      const signedEffect =
        acc.class === 'revenue'
          ? (acc.contra ? -netBalance : netBalance)
          : (acc.contra ? netBalance : -netBalance);
      switch (acc.ifrs18Category) {
        case 'operating':
          if (acc.class === 'revenue') {
            if (acc.contra) operatingExpenses += netBalance;
            else operatingRevenue += netBalance;
          } else {
            if (acc.contra) operatingRevenue += netBalance;
            else operatingExpenses += netBalance;
          }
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
          if (acc.class === 'revenue') {
            if (acc.contra) operatingExpenses += netBalance;
            else operatingRevenue += netBalance;
          } else {
            if (acc.contra) operatingRevenue += netBalance;
            else operatingExpenses += netBalance;
          }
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
          if (acc.contra) {
            drawings += netBalance;
          } else if (acc.code === '3200') {
            existingRetainedEarnings += netBalance;
          } else {
            openingCapital += netBalance;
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

  const openingEquity = openingCapital + existingRetainedEarnings;
  const endingRetainedEarnings = existingRetainedEarnings + netIncome - drawings;
  const endingEquity = openingCapital + endingRetainedEarnings;

  const totalAssets = currentAssets + nonCurrentAssets - contraAssets;
  const totalLiabilitiesAndEquity =
    currentLiabilities + nonCurrentLiabilities + endingEquity;

  let operatingCashInflows = 0;
  let operatingCashOutflows = 0;
  let investingCashFlow = 0;
  let financingCashFlow = 0;

  let nonCashInvestingPayables = 0;
  const markedCashAccounts = accounts.filter((account) => account.isCash);
  const hasStandardCashAccount = accounts.some(
    (account) =>
      account.fsLine === 'current_asset' &&
      (account.code === '1010' || account.code === '1020')
  );
  const cashCodes = new Set(
    (markedCashAccounts.length > 0
      ? markedCashAccounts
      : accounts.filter(
          (account) =>
            account.fsLine === 'current_asset' &&
            (account.code === '1010' ||
              account.code === '1020' ||
              (account.code === '1110' && !hasStandardCashAccount))
        )
    ).map((account) => account.code)
  );

  for (const entry of entries) {
    let entryCashDelta = 0;
    const counterClasses = new Set<AccountDef['class']>();
    const counterFsLines = new Set<AccountDef['fsLine']>();

    for (const line of entry) {
      if (cashCodes.has(line.account)) {
        entryCashDelta += line.side === 'debit' ? line.amount : -line.amount;
      } else {
        const def = accMap.get(line.account);
        if (def) {
          counterClasses.add(def.class);
          counterFsLines.add(def.fsLine);
        }
      }
    }

    if (counterFsLines.has('non_current_asset')) {
      for (const line of entry) {
        if (accMap.get(line.account)?.fsLine === 'current_liability') {
          nonCashInvestingPayables += line.side === 'credit' ? line.amount : -line.amount;
        }
      }
    }

    if (entryCashDelta === 0) continue;

    if (counterClasses.has('equity') || counterFsLines.has('non_current_liability')) {
      financingCashFlow += entryCashDelta;
    } else if (counterFsLines.has('non_current_asset')) {
      investingCashFlow += entryCashDelta;
    } else {
      if (entryCashDelta > 0) operatingCashInflows += entryCashDelta;
      else operatingCashOutflows += -entryCashDelta;
    }
  }

  const directOperatingCF = operatingCashInflows - operatingCashOutflows;
  const directNetCashChange = directOperatingCF + investingCashFlow + financingCashFlow;

    let receivablesChange = 0;
  let inventoryChange = 0;
  let prepaymentsChange = 0;
  let payablesAndAccrualsChange = 0;
  let unearnedRevenueChange = 0;

  for (const row of tb.rows) {
    const acc = row.account;
    if (acc.isCash || cashCodes.has(acc.code)) continue;
    const netBal =
      acc.normalSide === 'debit'
        ? row.netDebit - row.netCredit
        : row.netCredit - row.netDebit;

    if (acc.fsLine === 'contra_asset') {
      if (acc.code === '1190' || acc.name.en.toLowerCase().includes('credit loss') || acc.name.en.toLowerCase().includes('allowance')) {
        receivablesChange += netBal;
      } else {
        nonCashDepreciation += netBal;
      }
    } else if (acc.fsLine === 'current_asset') {
      if (acc.code === '1100' || acc.code === '1110' || acc.code === '1120' || acc.code === '1130') {
        receivablesChange -= netBal;
      } else if (acc.code === '1200' || acc.code === '1210' || acc.code === '1220' || acc.code === '1230') {
        if (acc.name.en.toLowerCase().includes('prepaid')) {
          prepaymentsChange -= netBal;
        } else {
          inventoryChange -= netBal;
        }
      } else {
        prepaymentsChange -= netBal;
      }
    } else if (acc.fsLine === 'current_liability') {
      if (acc.code === '2210' || acc.name.en.toLowerCase().includes('unearned')) {
        unearnedRevenueChange += netBal;
      } else {
        payablesAndAccrualsChange += netBal;
      }
    }
  }

  payablesAndAccrualsChange -= nonCashInvestingPayables;
  const indirectWorkingCapitalAdjustments =
    receivablesChange +
    inventoryChange +
    prepaymentsChange +
    payablesAndAccrualsChange +
    unearnedRevenueChange;
  const indirectOperatingCF =
    operatingProfit +
    nonCashDepreciation +
    indirectWorkingCapitalAdjustments -
    incomeTax;

  const indirectNetCashChange = indirectOperatingCF + investingCashFlow + financingCashFlow;

  return {
    trialBalance,
    totalTrialDebit: tb.totalDebit,
    totalTrialCredit: tb.totalCredit,
    incomeStatement: {
      operatingRevenue,
      operatingExpenses,
      operatingProfit,
      investingNet,
      financingNet,
      profitBeforeFinancingAndTax,
      incomeTax,
      discontinuedNet,
      netIncome
    },
    balanceSheet: {
      currentAssets,
      nonCurrentAssets,
      contraAssets,
      totalAssets,
      currentLiabilities,
      nonCurrentLiabilities,
      openingEquity,
      drawings,
      netIncome,
      endingEquity,
      totalLiabilitiesAndEquity,
      isBalanced: totalAssets === totalLiabilitiesAndEquity
    },
    equityStatement: {
      openingCapital,
      netIncome,
      drawings,
      endingRetainedEarnings,
      endingTotalEquity: endingEquity
    },
    cashFlowStatement: {
      direct: {
        operatingCashInflows,
        operatingCashOutflows,
        operatingCashFlow: directOperatingCF,
        investingCashFlow,
        financingCashFlow,
        netCashChange: directNetCashChange
      },
      indirect: {
        operatingProfit,
        nonCashDepreciation,
                workingCapitalAdjustments: indirectWorkingCapitalAdjustments,
        workingCapitalDetails: {
          receivablesChange,
          inventoryChange,
          prepaymentsChange,
          payablesAndAccrualsChange,
          unearnedRevenueChange
        },
        operatingCashFlow: indirectOperatingCF,
        investingCashFlow,
        financingCashFlow,
        netCashChange: indirectNetCashChange
      }
    }
  };
}

export function buildFinancialStatements(
  project: ProjectPackage,
  answers: StepAnswer[]
): FullFinancialStatements {
  const entries: JournalLine[][] = [];
  for (const ans of answers) {
    if (ans.response.kind === 'journal') {
      entries.push(ans.response.lines);
    }
  }
  return buildFinancialStatementsFromEntries(project.accounts, entries);
}


