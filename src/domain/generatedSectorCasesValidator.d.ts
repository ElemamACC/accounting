import type { ErrorObject } from 'ajv';

type Validator = ((input: unknown) => boolean) & {
  errors?: ErrorObject[] | null;
};

export const validateSectorCasesFn: Validator;
