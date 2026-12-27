import type { ErrorObject } from 'ajv';
import type { AttemptRecord } from './types.js';

type Validator<T> = ((input: unknown) => input is T) & {
  errors?: ErrorObject[] | null;
};

export const validateAttemptFn: Validator<AttemptRecord>;
