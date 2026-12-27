import type { AttemptRecord, ProjectPackage } from './types.js';

export function getAttemptStepIds(
  project: ProjectPackage,
  projectVersion: string
): string[] {
  const steps =
    projectVersion === '1.0.0'
      ? project.steps.filter((step) => step.stage === 'journal' || step.stage === 'adjustment')
      : projectVersion === '2.0.0'
        ? project.steps.filter((step) => step.stage !== 'statements')
        : project.steps;
  return steps.map((step) => step.id);
}

export function migrateAttemptRecord(
  attempt: AttemptRecord,
  project: ProjectPackage
): AttemptRecord {
  if (attempt.projectId !== project.id || attempt.stepIds?.length) return attempt;
  return {
    ...attempt,
    stepIds: getAttemptStepIds(project, attempt.projectVersion)
  };
}
