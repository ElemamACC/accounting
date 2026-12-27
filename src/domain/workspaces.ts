export const WORKSPACE_IDS = [
  'financial-accounting',
  'costs-inventory',
  'tax-zakat',
  'audit-controls',
  'analysis-budgets'
] as const;

export type WorkspaceId = (typeof WORKSPACE_IDS)[number];

export interface WorkspaceDefinition {
  id: WorkspaceId;
  title: { ar: string; en: string };
  description: { ar: string; en: string };
  tools: string[];
  standardIds: string[];
  exerciseIds: string[];
}

export function getWorkspace(
  workspaces: WorkspaceDefinition[],
  id: WorkspaceId
): WorkspaceDefinition | undefined {
  return workspaces.find((workspace) => workspace.id === id);
}

export function filterWorkspaceResources<T extends { id: string }>(
  resources: T[],
  allowedIds: string[]
): T[] {
  const allowed = new Set(allowedIds);
  return resources.filter((resource) => allowed.has(resource.id));
}
