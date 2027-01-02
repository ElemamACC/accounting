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
  const ids = input.answers.map(a=>a.stepId);
  if (new Set(ids).size !== ids.length || (input.stepIds && (new Set(input.stepIds).size !== input.stepIds.length || ids.some((id,i)=>input.stepIds![i]!==id)))) return {ok:false,errors:['Invalid step sequence']};
  if (input.rubricVersion === '4.0.0' && (input.status === 'completed' ? (!input.stepIds?.length || ids.length !== input.stepIds.length || input.finalScore === null) : input.finalScore !== null)) return {ok:false,errors:['Invalid completion state']};
  if (input.answers.some(a=>a.response.kind === 'journal' && a.response.lines.some(l=>!Number.isSafeInteger(l.amount)||l.amount<=0))) return {ok:false,errors:['Invalid journal amounts']};
  return { ok: true, data: input };
}