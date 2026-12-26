import Ajv, { type ErrorObject } from 'ajv';
import type { AttemptRecord, BackupPackage, ProjectPackage } from './types.js';

const localizedTextSchema = {
  type: 'object',
  required: ['ar', 'en'],
  additionalProperties: false,
  properties: {
    ar: { type: 'string', minLength: 1 },
    en: { type: 'string', minLength: 1 }
  }
} as const;

const journalLineSchema = {
  type: 'object',
  required: ['account', 'side', 'amount'],
  additionalProperties: false,
  properties: {
    account: { type: 'string', minLength: 1 },
    side: { type: 'string', enum: ['debit', 'credit'] },
    amount: { type: 'integer', minimum: 1 }
  }
} as const;

export const projectSchema = {
  type: 'object',
  required: [
    'schemaVersion',
    'id',
    'version',
    'type',
    'title',
    'currency',
    'period',
    'accounts',
    'documents',
    'steps'
  ],
  additionalProperties: false,
  properties: {
    schemaVersion: { type: 'integer', const: 1 },
    id: { type: 'string', minLength: 1 },
    version: { type: 'string', minLength: 1 },
    type: { type: 'string', enum: ['service', 'merchandising', 'manufacturing'] },
    title: localizedTextSchema,
    currency: {
      type: 'object',
      required: ['code', 'minorUnit'],
      additionalProperties: false,
      properties: {
        code: { type: 'string', minLength: 3, maxLength: 3 },
        minorUnit: { type: 'integer', minimum: 0, maximum: 6 }
      }
    },
    period: {
      type: 'object',
      required: ['start', 'end'],
      additionalProperties: false,
      properties: {
        start: { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$' },
        end: { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$' }
      }
    },
    accounts: {
      type: 'array',
      minItems: 1,
      items: {
        type: 'object',
        required: ['code', 'name', 'class', 'normalSide', 'contra', 'fsLine', 'ifrs18Category'],
        additionalProperties: false,
        properties: {
          code: { type: 'string', minLength: 1 },
          name: localizedTextSchema,
          class: { type: 'string', enum: ['asset', 'liability', 'equity', 'revenue', 'expense'] },
          normalSide: { type: 'string', enum: ['debit', 'credit'] },
          contra: { type: 'boolean' },
          fsLine: {
            type: 'string',
            enum: [
              'current_asset',
              'non_current_asset',
              'contra_asset',
              'current_liability',
              'non_current_liability',
              'equity',
              'income_summary',
              'revenue',
              'expense'
            ]
          },
          ifrs18Category: {
            type: 'string',
            enum: ['operating', 'investing', 'financing', 'income_tax', 'discontinued', 'none']
          },
          isCash: { type: 'boolean' }
        }
      }
    },
    documents: {
      type: 'array',
      items: {
        type: 'object',
        required: ['id', 'type', 'date', 'party', 'number', 'amount', 'checks', 'expected', 'rejectReasons'],
        additionalProperties: false,
        properties: {
          id: { type: 'string', minLength: 1 },
          type: localizedTextSchema,
          date: { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$' },
          party: localizedTextSchema,
          number: { type: 'string', minLength: 1 },
          amount: { type: 'integer', minimum: 1 },
          taxNumber: { type: 'string' },
          checks: {
            type: 'object',
            required: ['dateValid', 'addressedToCompany', 'stamped', 'taxNoApplicable', 'taxNoValid'],
            additionalProperties: false,
            properties: {
              dateValid: { type: 'boolean' },
              addressedToCompany: { type: 'boolean' },
              stamped: { type: 'boolean' },
              taxNoApplicable: { type: 'boolean' },
              taxNoValid: { type: 'boolean' }
            }
          },
          expected: { type: 'string', enum: ['accept', 'reject'] },
          rejectReasons: {
            type: 'array',
            items: {
              type: 'string',
              enum: ['INVALID_DATE', 'WRONG_RECIPIENT', 'MISSING_STAMP', 'INVALID_TAX_NO']
            }
          }
        }
      }
    },
    steps: {
      type: 'array',
      minItems: 1,
      items: {
        type: 'object',
        required: ['id', 'stage', 'prompt', 'rule', 'expected', 'accept', 'why'],
        additionalProperties: false,
        properties: {
          id: { type: 'string', minLength: 1 },
          stage: { type: 'string', enum: ['setup', 'document', 'journal', 'adjustment', 'statements'] },
          documentId: { type: 'string', minLength: 1 },
          prompt: localizedTextSchema,
          rule: localizedTextSchema,
          expected: {
            type: 'object',
            required: ['lines'],
            additionalProperties: false,
            properties: {
              lines: { type: 'array', items: journalLineSchema }
            }
          },
          accept: {
            type: 'array',
            items: {
              type: 'object',
              required: ['lines'],
              additionalProperties: false,
              properties: {
                lines: { type: 'array', items: journalLineSchema }
              }
            }
          },
          why: localizedTextSchema
        }
      }
    }
  }
} as const;

export const attemptSchema = {
  type: 'object',
  required: [
    'schemaVersion',
    'attemptId',
    'projectId',
    'projectVersion',
    'rubricVersion',
    'mode',
    'status',
    'startedAt',
    'updatedAt',
    'answers',
    'finalScore'
  ],
  additionalProperties: false,
  properties: {
    schemaVersion: { type: 'integer', const: 1 },
    attemptId: { type: 'string', minLength: 1 },
    projectId: { type: 'string', minLength: 1 },
    projectVersion: { type: 'string', minLength: 1 },
    rubricVersion: { type: 'string', minLength: 1 },
    mode: { type: 'string', enum: ['practice', 'exam'] },
    status: { type: 'string', enum: ['in_progress', 'completed'] },
    startedAt: { type: 'string', minLength: 1 },
    updatedAt: { type: 'string', minLength: 1 },
    answers: {
      type: 'array',
      items: {
        type: 'object',
        required: ['stepId', 'tryNo', 'response', 'score'],
        additionalProperties: false,
        properties: {
          stepId: { type: 'string', minLength: 1 },
          tryNo: { type: 'integer', minimum: 1 },
          response: {
            oneOf: [
              {
                type: 'object',
                required: ['kind', 'lines'],
                additionalProperties: false,
                properties: {
                  kind: { const: 'journal' },
                  lines: { type: 'array', items: journalLineSchema }
                }
              },
              {
                type: 'object',
                required: ['kind', 'decision', 'reasons'],
                additionalProperties: false,
                properties: {
                  kind: { const: 'document' },
                  decision: { type: 'string', enum: ['accept', 'reject'] },
                  reasons: {
                    type: 'array',
                    items: {
                      type: 'string',
                      enum: ['INVALID_DATE', 'WRONG_RECIPIENT', 'MISSING_STAMP', 'INVALID_TAX_NO']
                    }
                  }
                }
              },
              {
                type: 'object',
                required: ['kind', 'classifications'],
                additionalProperties: false,
                properties: {
                  kind: { const: 'setup' },
                  classifications: {
                    type: 'array',
                    items: {
                      type: 'object',
                      required: ['code', 'class', 'normalSide'],
                      additionalProperties: false,
                      properties: {
                        code: { type: 'string', minLength: 1 },
                        class: { type: 'string', enum: ['asset', 'liability', 'equity', 'revenue', 'expense'] },
                        normalSide: { type: 'string', enum: ['debit', 'credit'] }
                      }
                    }
                  }
                }
              },
              {
                type: 'object',
                required: ['kind', 'classifications', 'closingLines'],
                additionalProperties: false,
                properties: {
                  kind: { const: 'statements' },
                  classifications: {
                    type: 'array',
                    items: {
                      type: 'object',
                      required: ['code', 'bucket'],
                      additionalProperties: false,
                      properties: {
                        code: { type: 'string', minLength: 1 },
                        bucket: {
                          type: 'string',
                          enum: [
                            'operating',
                            'investing',
                            'financing',
                            'income_tax',
                            'discontinued',
                            'current_asset',
                            'non_current_asset',
                            'contra_asset',
                            'current_liability',
                            'non_current_liability',
                            'equity'
                          ]
                        }
                      }
                    }
                  },
                  closingLines: { type: 'array', items: journalLineSchema }
                }
              }
            ]
          },
          score: { type: 'number', minimum: 0, maximum: 100 }
        }
      }
    },
    finalScore: { type: ['number', 'null'], minimum: 0, maximum: 100 }
  }
} as const;

export const backupSchema = {
  type: 'object',
  required: ['app', 'schemaVersion', 'exportedAt', 'attempts', 'settings'],
  additionalProperties: false,
  properties: {
    app: { const: 'accounting-trainer-pwa' },
    schemaVersion: { type: 'integer', const: 1 },
    exportedAt: { type: 'string', minLength: 1 },
    attempts: { type: 'array', items: attemptSchema },
    settings: {
      type: 'object',
      required: ['lang', 'displayCurrency', 'decimalPlaces'],
      additionalProperties: false,
      properties: {
        lang: { type: 'string', enum: ['ar', 'en'] },
        displayCurrency: { type: 'string', minLength: 1 },
        decimalPlaces: { type: 'integer', minimum: 0, maximum: 6 }
      }
    }
  }
} as const;

const ajv = new Ajv({ allErrors: true });
const validateProjectFn = ajv.compile<ProjectPackage>(projectSchema);
const validateAttemptFn = ajv.compile<AttemptRecord>(attemptSchema);
const validateBackupFn = ajv.compile<BackupPackage>(backupSchema);

function formatErrors(errors: ErrorObject[] | null | undefined): string[] {
  if (!errors || errors.length === 0) return ['Unknown validation error'];
  return errors.map((e) => `${e.instancePath || '/'} ${e.message ?? 'invalid'}`);
}

export type ValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; errors: string[] };

export function validateProjectPackage(input: unknown): ValidationResult<ProjectPackage> {
  if (!validateProjectFn(input)) {
    return { ok: false, errors: formatErrors(validateProjectFn.errors) };
  }

  const accountCodes = new Set<string>();
  for (const acc of input.accounts) {
    if (accountCodes.has(acc.code)) {
      return { ok: false, errors: [`Duplicate account code: ${acc.code}`] };
    }
    if (acc.isCash && (acc.class !== 'asset' || acc.fsLine !== 'current_asset')) {
      return {
        ok: false,
        errors: [`Cash account ${acc.code} must be a current asset`]
      };
    }
    accountCodes.add(acc.code);
  }

  const docIds = new Set(input.documents.map((d) => d.id));
  for (const step of input.steps) {
    if (step.documentId && !docIds.has(step.documentId)) {
      return { ok: false, errors: [`Step ${step.id} references missing document ${step.documentId}`] };
    }
    const candidates = [step.expected, ...step.accept];
    for (const candidate of candidates) {
      if (
        (step.stage === 'setup' || step.stage === 'document' || step.stage === 'statements') &&
        candidate.lines.length === 0
      ) {
        continue;
      }
      if (candidate.lines.length < 2) {
        return { ok: false, errors: [`Step ${step.id} must have at least 2 journal lines`] };
      }
      let debit = 0;
      let credit = 0;
      for (const line of candidate.lines) {
        if (!accountCodes.has(line.account)) {
          return { ok: false, errors: [`Step ${step.id} references unknown account ${line.account}`] };
        }
        if (line.side === 'debit') debit += line.amount;
        else credit += line.amount;
      }
      if (debit !== credit) {
        return { ok: false, errors: [`Step ${step.id} expected entry is unbalanced (${debit} != ${credit})`] };
      }
    }
  }

  return { ok: true, data: input };
}

export function validateAttemptRecord(input: unknown): ValidationResult<AttemptRecord> {
  if (!validateAttemptFn(input)) {
    return { ok: false, errors: formatErrors(validateAttemptFn.errors) };
  }
  return { ok: true, data: input };
}

export function validateBackupPackage(input: unknown): ValidationResult<BackupPackage> {
  if (!validateBackupFn(input)) {
    return { ok: false, errors: formatErrors(validateBackupFn.errors) };
  }
  return { ok: true, data: input };
}
