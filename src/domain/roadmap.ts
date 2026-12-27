export const ROADMAP_STEPS = [
  { id: 'foundations', order: 1 },
  { id: 'source-documents', order: 2 },
  { id: 'journal-and-ledgers', order: 3 },
  { id: 'reconciliations', order: 4 },
  { id: 'financial-statements', order: 5 },
  { id: 'analysis-and-controls', order: 6 },
  { id: 'sector-practice', order: 7 }
] as const;

export type RoadmapStepId = (typeof ROADMAP_STEPS)[number]['id'];
export type RoadmapProgress = RoadmapStepId[];

export function updateRoadmapProgress(
  progress: RoadmapProgress,
  stepId: RoadmapStepId,
  completed: boolean
): RoadmapProgress {
  const updated = new Set(progress);
  if (completed) updated.add(stepId);
  else updated.delete(stepId);
  return ROADMAP_STEPS
    .filter((step) => updated.has(step.id))
    .map((step) => step.id);
}

export function normalizeRoadmapProgress(value: unknown): RoadmapProgress {
  if (!Array.isArray(value)) return [];
  const saved = new Set(value.filter(
    (item): item is RoadmapStepId =>
      typeof item === 'string' &&
      ROADMAP_STEPS.some((step) => step.id === item)
  ));
  return ROADMAP_STEPS.filter((step) => saved.has(step.id)).map((step) => step.id);
}
