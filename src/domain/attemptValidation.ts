import type { AttemptRecord } from './types.js';
import { attemptSchema, type ValidationResult } from './schemaDefinitions.js';
import { validateAttemptFn } from './generatedAttemptValidator.js';
import { formatValidationErrors } from './validationErrors.js';

export { attemptSchema };
export type { ValidationResult };

export function validateAttemptRecord(input: unknown): ValidationResult<AttemptRecord> {
  if (!validateAttemptFn(input)) {
    return { ok: false, errors: formatValidationErrors(validateAttemptFn.errors) };
  }
  return { ok: true, data: input };
}
