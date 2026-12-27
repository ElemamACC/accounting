import { describe, expect, it } from 'vitest';
import {
  filterWorkspaceResources,
  getWorkspace,
  WORKSPACE_IDS,
  type WorkspaceDefinition
} from '../src/domain/workspaces.js';
import {
  normalizeRoadmapProgress,
  ROADMAP_STEPS,
  updateRoadmapProgress
} from '../src/domain/roadmap.js';

describe('isolated learning workspaces', () => {
  it('defines five workspaces with independent resource lists', () => {
    expect(WORKSPACE_IDS).toHaveLength(5);
    const workspace: WorkspaceDefinition = {
      id: 'financial-accounting',
      title: { ar: 'مالية', en: 'Financial' },
      description: { ar: 'وصف', en: 'Description' },
      tools: ['journals'],
      standardIds: ['ias-7'],
      exerciseIds: ['exercise-01']
    };
    expect(getWorkspace([workspace], workspace.id)?.standardIds).toEqual(['ias-7']);
    expect(filterWorkspaceResources(
      [{ id: 'ias-7' }, { id: 'ias-2' }],
      workspace.standardIds
    )).toEqual([{ id: 'ias-7' }]);
  });
});

describe('local accountant roadmap progress', () => {
  it('normalizes unknown IDs and keeps completion in roadmap order', () => {
    expect(normalizeRoadmapProgress(['sector-practice', 'unknown', 'foundations', 'foundations']))
      .toEqual(['foundations', 'sector-practice']);
    const progress = updateRoadmapProgress([], ROADMAP_STEPS[1]!.id, true);
    expect(updateRoadmapProgress(progress, ROADMAP_STEPS[0]!.id, true))
      .toEqual(['foundations', 'source-documents']);
  });
});
