import type { ErrorObject } from 'ajv';
import type { AttemptRecord, BackupPackage, ProjectPackage } from './types.js';

type Validator<T> = ((input: unknown) => input is T) & {
  errors?: ErrorObject[] | null;
};

export const validateProjectFn: Validator<ProjectPackage>;
export const validateAttemptFn: Validator<AttemptRecord>;
export const validateBackupFn: Validator<BackupPackage>;
