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
  return { ok: true, data: input };
}
