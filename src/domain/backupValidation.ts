import { validateAttemptRecord } from './attemptValidation.js';
import type { BackupPackage } from './types.js';
import { backupSchema, type ValidationResult } from './schemaDefinitions.js';
import { validateBackupFn } from './generatedBackupValidator.js';
import { formatValidationErrors } from './validationErrors.js';

export { backupSchema };
export type { ValidationResult };

export function validateBackupPackage(input: unknown): ValidationResult<BackupPackage> {
  if (!validateBackupFn(input)) {
    return { ok: false, errors: formatValidationErrors(validateBackupFn.errors) };
  }
  if (new Set(input.attempts.map(a=>a.attemptId)).size !== input.attempts.length || input.attempts.filter(a=>a.mode==='exam'&&a.status==='in_progress').length > 1 || input.attempts.some(a=>!validateAttemptRecord(a).ok)) return {ok:false,errors:['Invalid or duplicate backup attempt']};
  return { ok: true, data: input };
}