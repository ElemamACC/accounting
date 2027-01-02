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

  const cashCodes = new Set(accounts.filter(a=>a.isCash === true).map(a=>a.code));
  if (!cashCodes.size) accounts.filter(a=>a.fsLine==='current_asset'&&['1010','1020'].includes(a.code)).forEach(a=>cashCodes.add(a.code));
  type Category='operating'|'investing'|'financing';
  const wc=(a:AccountDef):boolean=>a.fsLine==='current_asset'||a.fsLine==='current_liability';
  const pnl=(a:AccountDef):boolean=>a.class==='revenue'||a.class==='expense';
  const category=(a:AccountDef):Category=>{
    if(a.class==='equity'||a.fsLine==='non_current_liability')return 'financing';
    if(pnl(a)&&a.ifrs18Category==='financing')return 'financing';
    if(a.fsLine==='non_current_asset'||(pnl(a)&&a.ifrs18Category==='investing'))return 'investing';
    return 'operating';
  };
  const accruals = new Map<string,{category:Category;amount:number}[]>();
  let operatingCashInflows=0,operatingCashOutflows=0,investingCashFlow=0,financingCashFlow=0;
  let receivablesChange=0,inventoryChange=0,prepaymentsChange=0,payablesAndAccrualsChange=0,unearnedRevenueChange=0;
  function addWorking(a:AccountDef,value:number):void {
    if(a.fsLine==='current_liability'){
      if(a.name.en.toLowerCase().includes('unearned')||a.code==='2210')unearnedRevenueChange+=value;
      else payablesAndAccrualsChange+=value;
    }else if(a.name.en.toLowerCase().includes('receivable')||a.name.en.toLowerCase().includes('allowance')||['1100','1110','1120','1130','1190'].includes(a.code))receivablesChange+=value;
    else if(a.name.en.toLowerCase().includes('inventory')||a.name.en.toLowerCase().includes('stock')||a.name.en.toLowerCase().includes('work in process'))inventoryChange+=value;
    else prepaymentsChange+=value;
  }
  function opEffect(a:AccountDef,side:'debit'|'credit',v:number):number {
    return pnl(a)&&category(a)==='operating' ? (side==='credit'?v:-v) : 0;
  }
  function cashMovement(c:Category,delta:number,counter:AccountDef):void {
    if(c==='investing')investingCashFlow+=delta;
    else if(c==='financing')financingCashFlow+=delta;
    else {
      if(delta>0)operatingCashInflows+=delta;else operatingCashOutflows-=delta;
      if(!pnl(counter))addWorking(counter,delta);
    }
  }
  // Pair the debit and credit legs of each source voucher. Consume noncash pairs
  // first to isolate cash in combined cash/noncash transactions. Track credit
  // acquisitions/disposals through their settlement account, FIFO within it.
  for(const voucher of entries){
    const net=new Map<string,number>();
    for(const l of voucher)net.set(l.account,(net.get(l.account)??0)+(l.side==='debit'?l.amount:-l.amount));
    const ds=Array.from(net).filter(([,v])=>v>0).map(([code,amount])=>({a:accMap.get(code)!,amount}));
    const cs=Array.from(net).filter(([,v])=>v<0).map(([code,v])=>({a:accMap.get(code)!,amount:-v}));
    ds.sort((x,y)=>Number(cashCodes.has(x.a.code))-Number(cashCodes.has(y.a.code)));
    cs.sort((x,y)=>Number(cashCodes.has(x.a.code))-Number(cashCodes.has(y.a.code)));
    for(const d of ds)for(const c of cs){
      const n=Math.min(d.amount,c.amount);if(!n)continue;d.amount-=n;c.amount-=n;
      const dc=cashCodes.has(d.a.code),cc=cashCodes.has(c.a.code);
      if(dc&&cc)continue;
      if(dc||cc){
        const counter=dc?c.a:d.a;
        let remaining=n;
        const queue=accruals.get(counter.code);
        if(queue&&((counter.class==='liability'&&cc)||(counter.class==='asset'&&dc))){
          for(const record of queue){const paid=Math.min(record.amount,remaining);if(!paid)continue;record.amount-=paid;remaining-=paid;cashMovement(record.category,dc?paid:-paid,counter);}
        }
        if(remaining)cashMovement(category(counter),dc?remaining:-remaining,counter);
        continue;
      }
      const dcat=category(d.a),ccat=category(c.a);
      // Record the origin of a non-operating payable/receivable independently
      // of settlement. Record operating origins too for mixed account FIFO.
      if(c.a.class==='liability'&&wc(c.a)){
        const q=accruals.get(c.a.code)??[];q.push({category:dcat,amount:n});accruals.set(c.a.code,q);
      }
      if(d.a.class==='asset'&&wc(d.a)){
        const q=accruals.get(d.a.code)??[];q.push({category:ccat,amount:n});accruals.set(d.a.code,q);
      }
      const effect=opEffect(d.a,'debit',n)+opEffect(c.a,'credit',n);
      if(effect!==0){
        const other=pnl(d.a)?c.a:d.a;
        if(wc(other)||other.code==='1190'||other.name.en.toLowerCase().includes('allowance'))addWorking(other,-effect);
        else nonCashDepreciation-=effect;
      } else if(wc(d.a)&&wc(c.a)&&dcat==='operating'&&ccat==='operating'){
        addWorking(d.a,-n);addWorking(c.a,n);
      }
    }
  }
  const directOperatingCF=operatingCashInflows-operatingCashOutflows;
  const directNetCashChange=directOperatingCF+investingCashFlow+financingCashFlow;
  const indirectWorkingCapitalAdjustments=receivablesChange+inventoryChange+prepaymentsChange+payablesAndAccrualsChange+unearnedRevenueChange;
  const indirectOperatingCF=operatingProfit+nonCashDepreciation+indirectWorkingCapitalAdjustments-incomeTax+discontinuedNet;
  const indirectNetCashChange=indirectOperatingCF+investingCashFlow+financingCashFlow;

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

