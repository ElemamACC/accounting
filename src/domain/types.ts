export type Lang = 'ar' | 'en';

export interface LocalizedText {
  ar: string;
  en: string;
}

export type Stage = 'setup' | 'document' | 'journal' | 'adjustment' | 'statements';

export type AccountClass = 'asset' | 'liability' | 'equity' | 'revenue' | 'expense';
export type Side = 'debit' | 'credit';

export type Ifrs18Category =
  | 'operating'
  | 'investing'
  | 'financing'
  | 'income_tax'
  | 'discontinued'
  | 'none';

export type FsLine =
  | 'current_asset'
  | 'non_current_asset'
  | 'contra_asset'
  | 'current_liability'
  | 'non_current_liability'
  | 'equity'
  | 'income_summary'
  | 'revenue'
  | 'expense';

export type StatementBucket =
  | 'operating'
  | 'investing'
  | 'financing'
  | 'income_tax'
  | 'discontinued'
  | 'current_asset'
  | 'non_current_asset'
  | 'contra_asset'
  | 'current_liability'
  | 'non_current_liability'
  | 'equity';

export interface AccountDef {
  code: string;
  name: LocalizedText;
  class: AccountClass;
  normalSide: Side;
  contra: boolean;
  fsLine: FsLine;
  ifrs18Category: Ifrs18Category;
  isCash?: boolean;
}

export interface DocumentChecks {
  dateValid: boolean;
  addressedToCompany: boolean;
  stamped: boolean;
  taxNoApplicable: boolean;
  taxNoValid: boolean;
}

export type RejectReasonCode =
  | 'INVALID_DATE'
  | 'WRONG_RECIPIENT'
  | 'MISSING_STAMP'
  | 'INVALID_TAX_NO';

export interface DocumentDef {
  id: string;
  type: LocalizedText;
  date: string;
  party: LocalizedText;
  number: string;
  amount: number; // integer in minor units
  taxNumber?: string;
  checks: DocumentChecks;
  expected: 'accept' | 'reject';
  rejectReasons: RejectReasonCode[];
}

export interface JournalLine {
  account: string;
  side: Side;
  amount: number; // integer in minor units
}

export interface JournalExpected {
  lines: JournalLine[];
}

export interface StepDef {
  id: string;
  stage: Stage;
  documentId?: string;
  prompt: LocalizedText;
  rule: LocalizedText;
  expected: JournalExpected;
  accept: JournalExpected[];
  why: LocalizedText;
}

export interface ProjectPackage {
  schemaVersion: number;
  id: string;
  version: string;
  type: 'service' | 'merchandising' | 'manufacturing';
  title: LocalizedText;
  currency: {
    code: string;
    minorUnit: number;
  };
  period: {
    start: string;
    end: string;
  };
  accounts: AccountDef[];
  documents: DocumentDef[];
  steps: StepDef[];
}

export type AttemptMode = 'practice' | 'exam';
export type AttemptStatus = 'in_progress' | 'completed';

export interface JournalResponse {
  kind: 'journal';
  lines: JournalLine[];
}

export interface DocumentResponse {
  kind: 'document';
  decision: 'accept' | 'reject';
  reasons: RejectReasonCode[];
}

export interface SetupAccountClassification {
  code: string;
  class?: AccountClass;
  normalSide?: Side;
}

export interface SetupResponse {
  kind: 'setup';
  classifications: SetupAccountClassification[];
}

export interface StatementBalanceClassification {
  code: string;
  bucket?: StatementBucket;
}

export interface StatementsResponse {
  kind: 'statements';
  classifications: StatementBalanceClassification[];
  closingLines: JournalLine[];
}

export type StepResponse =
  | JournalResponse
  | DocumentResponse
  | SetupResponse
  | StatementsResponse;

export interface StepAnswer {
  stepId: string;
  tryNo: number;
  response: StepResponse;
  score: number;
}

export interface AttemptRecord {
  schemaVersion: number;
  attemptId: string;
  projectId: string;
  projectVersion: string;
  stepIds?: string[];
  rubricVersion: string;
  mode: AttemptMode;
  status: AttemptStatus;
  startedAt: string;
  updatedAt: string;
  answers: StepAnswer[];
  finalScore: number | null;
}

export interface DraftJournalLine {
  account: string;
  side: Side | '';
  amountMajor: string;
}

export interface AttemptDraftRecord {
  attemptId: string;
  projectId: string;
  projectVersion: string;
  stepId: string;
  journalLines: DraftJournalLine[];
  closingLines: DraftJournalLine[];
  setup: Record<string, { class?: AccountClass; normalSide?: Side }>;
  statementBuckets: Record<string, StatementBucket>;
  documentDecision: 'accept' | 'reject' | null;
  documentReasons: RejectReasonCode[];
  updatedAt: string;
}

export interface UserSettings {
  lang: Lang;
  displayCurrency: string;
  decimalPlaces: number;
}

export interface BackupPackage {
  app: string;
  schemaVersion: number;
  exportedAt: string;
  attempts: AttemptRecord[];
  settings: UserSettings;
}

export type ProficiencyLevel =
  | 'beginner'
  | 'intermediate'
  | 'good'
  | 'very_good'
  | 'excellent';
