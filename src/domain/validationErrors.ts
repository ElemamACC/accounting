import type { ErrorObject } from 'ajv';

export function formatValidationErrors(errors: ErrorObject[] | null | undefined): string[] {
  if (!errors || errors.length === 0) return ['Unknown validation error'];
  return errors.map((error) => `${error.instancePath || '/'} ${error.message ?? 'invalid'}`);
}
