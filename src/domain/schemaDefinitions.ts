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

export const sectorCasePackageSchema = {
  type: 'object',
  required: ['schemaVersion', 'id', 'sector', 'currency', 'cases'],
  additionalProperties: true,
  properties: {
    schemaVersion: { type: 'integer', const: 1 },
    id: { type: 'string', minLength: 1 },
    sector: { type: 'string', enum: ['construction', 'restaurant', 'hotel', 'healthcare', 'customs', 'concrete'] },
    currency: {
      type: 'object',
      required: ['code', 'minorUnit'],
      additionalProperties: true,
      properties: {
        code: { type: 'string', pattern: '^[A-Z]{3}$' },
        minorUnit: { type: 'integer', minimum: 0, maximum: 6 }
      }
    },
    cases: {
      type: 'array',
      minItems: 3,
      items: {
        type: 'object',
        required: ['id', 'title', 'concept'],
        additionalProperties: true,
        properties: {
          id: { type: 'string', minLength: 1 },
          title: localizedTextSchema,
          concept: localizedTextSchema,
          journalEntries: {
            type: 'array',
            items: {
              type: 'array',
              minItems: 2,
              items: journalLineSchema
            }
          }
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
    stepIds: { type: 'array', items: { type: 'string', minLength: 1 } },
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
                      required: ['code'],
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
                      required: ['code'],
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

export type ValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; errors: string[] };
