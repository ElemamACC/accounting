import { isBalanced } from './engine.js';
import type { ProjectPackage } from './types.js';
import { projectSchema, type ValidationResult } from './schemaDefinitions.js';
import { validateProjectFn } from './generatedProjectValidator.js';
import { formatValidationErrors } from './validationErrors.js';

export { projectSchema };
export type { ValidationResult };

export function validateProjectPackage(input: unknown): ValidationResult<ProjectPackage> {
  if (!validateProjectFn(input)) {
    return {
      ok: false,
      errors: formatValidationErrors(validateProjectFn.errors)
    };
  }

  const accountCodes = new Set<string>();
  for (const account of input.accounts) {
    if (accountCodes.has(account.code)) {
      return { ok: false, errors: [`Duplicate account code: ${account.code}`] };
    }
    if (account.isCash && (account.class !== 'asset' || account.fsLine !== 'current_asset')) {
      return {
        ok: false,
        errors: [`Cash account ${account.code} must be a current asset`]
      };
    }
    accountCodes.add(account.code);
  }

  const documentIds = new Set(input.documents.map((document) => document.id));
  if (documentIds.size !== input.documents.length || new Set(input.steps.map(s => s.id)).size !== input.steps.length) return {ok:false,errors:['Duplicate document or step ID']};
  for (const step of input.steps) {
    if (step.documentId && !documentIds.has(step.documentId)) {
      return {
        ok: false,
        errors: [`Step ${step.id} references missing document ${step.documentId}`]
      };
    }
    for (const candidate of [step.expected, ...step.accept]) {
      if (
        (step.stage === 'setup' || step.stage === 'document' || step.stage === 'statements') &&
        candidate.lines.length === 0
      ) {
        continue;
      }
      if (candidate.lines.length < 2) {
        return { ok: false, errors: [`Step ${step.id} must have at least 2 journal lines`] };
      }
      let debit = 0;
      let credit = 0;
      for (const line of candidate.lines) {
        if (!accountCodes.has(line.account)) {
          return {
            ok: false,
            errors: [`Step ${step.id} references unknown account ${line.account}`]
          };
        }
        if (line.side === 'debit') debit += line.amount;
        else credit += line.amount;
      }
      if (!isBalanced(candidate.lines)) {
        return {
          ok: false,
          errors: [`Step ${step.id} expected entry is unbalanced (${debit} != ${credit})`]
        };
      }
    }
  }

  return { ok: true, data: input };
}