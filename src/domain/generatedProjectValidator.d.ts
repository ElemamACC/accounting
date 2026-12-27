import type { ErrorObject } from 'ajv';
import type { ProjectPackage } from './types.js';

type Validator<T> = ((input: unknown) => input is T) & {
  errors?: ErrorObject[] | null;
};

export const validateProjectFn: Validator<ProjectPackage>;
