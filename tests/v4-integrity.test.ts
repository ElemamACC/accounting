import { describe,it,expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { parseMinor,mulDivHalfAway } from '../src/domain/money.js';
import { calculateZakat } from '../src/domain/erpTaxZakat.js';
import { calculateInvestmentMetrics } from '../src/domain/finance.js';
import { validateProjectPackage } from '../src/domain/projectValidation.js';
import { isBalanced,generateExpectedClosingLines,computeTrialBalance } from '../src/domain/engine.js';
import { buildFinancialStatementsFromEntries } from '../src/domain/statements.js';
import { validateAttemptRecord } from '../src/domain/attemptValidation.js';
import type { AccountDef,JournalLine } from '../src/domain/types.js';
const catalog=JSON.parse(readFileSync('public/catalog.json','utf8')) as {packages:{path:string;sha256:string;sizeBytes:number;id:string;version:string}[]};
describe('v4 source and financial contracts',()=>{
 it('exact Arabic decimal, overflow and rounding',()=>{
  expect(parseMinor('١٢٫٣٤٥',3)).toBe(12345);expect(parseMinor('۱۲٫۳۴۵',3)).toBe(12345);
  expect(parseMinor('1.2345',3)).toBeNull();expect(parseMinor('1e3',3)).toBeNull();
  expect(mulDivHalfAway(-3,1,2)).toBe(-2);
  expect(isBalanced([{account:'a',side:'debit',amount:.1},{account:'b',side:'credit',amount:.1}])).toBe(false);
  expect(calculateZakat(100000,0,0,'gregorian').zakatDueMinor).toBe(2577);
  expect(calculateZakat(100000,0,0).zakatDueMinor).toBe(2500);
  expect(calculateInvestmentMetrics(1000,[1003],0).netPresentValueMinor).toBe(3);
  expect(calculateInvestmentMetrics(1000,[-50],0).netPresentValueMinor).toBe(-1050);
 });
 it.each(catalog.packages)('verifies bytes, balanced ledger, cash flow and closing for $id@$version',meta=>{
  const bytes=readFileSync('public/'+meta.path);
  expect(bytes.length).toBe(meta.sizeBytes);expect(createHash('sha256').update(bytes).digest('hex')).toBe(meta.sha256);
  const v=validateProjectPackage(JSON.parse(bytes.toString('utf8')));expect(v.ok).toBe(true);if(!v.ok)return;
  const p=v.data,entries=p.steps.filter(s=>s.stage==='journal'||s.stage==='adjustment').map(s=>s.expected.lines);
  expect(entries.every(isBalanced)).toBe(true);
  const fs=buildFinancialStatementsFromEntries(p.accounts,entries);
  expect(fs.balanceSheet.isBalanced).toBe(true);
  expect(fs.cashFlowStatement.indirect.netCashChange).toBe(fs.cashFlowStatement.direct.netCashChange);
  expect(fs.cashFlowStatement.indirect.operatingCashFlow).toBe(fs.cashFlowStatement.direct.operatingCashFlow);
  const actual=entries.flat().filter(l=>p.accounts.some(a=>a.code===l.account&&a.isCash)).reduce((n,l)=>n+(l.side==='debit'?l.amount:-l.amount),0);
  if(p.accounts.some(a=>a.isCash))expect(fs.cashFlowStatement.direct.netCashChange).toBe(actual);
  const closing=generateExpectedClosingLines(p.accounts,entries);
  const after=computeTrialBalance(p.accounts,entries.concat([closing]));
  expect(after.balanced).toBe(true);
  expect(after.rows.filter(row=>row.account.class==='revenue'||row.account.class==='expense'||row.account.fsLine==='income_summary').every(row=>row.netDebit===0&&row.netCredit===0)).toBe(true);
 });
 it('rejects fabricated v4 completion',()=>{
  expect(validateAttemptRecord({schemaVersion:1,attemptId:'fake',projectId:'service-01',projectVersion:'2.1.0',rubricVersion:'4.0.0',stepIds:['a'],mode:'exam',status:'completed',startedAt:'2027-01-01T00:00:00Z',updatedAt:'2027-01-01T00:00:00Z',answers:[],finalScore:100}).ok).toBe(false);
 });
 it('allocates mixed noncash acquisition and subsequent settlement',()=>{
  const a=(code:string,cls:AccountDef['class'],fs:AccountDef['fsLine'],cash=false):AccountDef=>({code,name:{ar:code,en:code},class:cls,normalSide:cls==='asset'?'debit':'credit',contra:false,fsLine:fs,ifrs18Category:'none',isCash:cash});
  const accounts=[a('1010','asset','current_asset',true),a('1200','asset','current_asset'),a('1500','asset','non_current_asset'),a('2010','liability','current_liability'),a('3010','equity','equity')];
  const l=(account:string,side:JournalLine['side'],amount:number):JournalLine=>({account,side,amount});
  const entries=[[l('1010','debit',3000),l('3010','credit',3000)],[l('1200','debit',500),l('1010','credit',500)],[l('1500','debit',1000),l('1200','credit',500),l('1010','credit',500)],[l('1500','debit',1000),l('2010','credit',1000)],[l('2010','debit',1000),l('1010','credit',1000)]];
  const fs=buildFinancialStatementsFromEntries(accounts,entries);
  expect(fs.cashFlowStatement.direct.investingCashFlow).toBe(-1500);
  expect(fs.cashFlowStatement.direct.operatingCashFlow).toBe(-500);
  expect(fs.cashFlowStatement.indirect.operatingCashFlow).toBe(-500);
 });
});
