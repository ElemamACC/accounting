import type { ErrorObject } from 'ajv';
import type { BackupPackage } from './types.js';

type Validator<T> = ((input: unknown) => input is T) & {
  errors?: ErrorObject[] | null;
};

export const validateBackupFn: Validator<BackupPackage>;
