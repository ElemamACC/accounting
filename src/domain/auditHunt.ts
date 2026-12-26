export interface AuditFinding {
  id: string;
  severity: 'high' | 'medium' | 'low';
  description: string;
}

export interface AuditHuntResult {
  found: string[];
  missed: string[];
  falsePositives: string[];
  scorePercent: number;
  requiresFollowUp: true;
}

export function scoreAuditHunt(
  selectedIds: string[],
  plantedFindings: AuditFinding[]
): AuditHuntResult {
  const expectedIds = new Set(plantedFindings.map((finding) => finding.id));
  if (
    expectedIds.size === 0 ||
    expectedIds.size !== plantedFindings.length ||
    selectedIds.some((id) => !id) ||
    new Set(selectedIds).size !== selectedIds.length
  ) {
    throw new RangeError('Audit findings and selected identifiers must be unique and non-empty.');
  }
  const selected = new Set(selectedIds);
  const found = plantedFindings
    .filter((finding) => selected.has(finding.id))
    .map((finding) => finding.id);
  const missed = plantedFindings
    .filter((finding) => !selected.has(finding.id))
    .map((finding) => finding.id);
  const falsePositives = selectedIds.filter((id) => !expectedIds.has(id));
  const scorePercent = Math.round((found.length / plantedFindings.length) * 100);
  return { found, missed, falsePositives, scorePercent, requiresFollowUp: true };
}

export type SubsequentEventTreatment = 'adjusting' | 'non_adjusting';

export function classifySubsequentEvent(
  evidenceOfConditionAtReportingDate: boolean
): SubsequentEventTreatment {
  return evidenceOfConditionAtReportingDate ? 'adjusting' : 'non_adjusting';
}

export type PriorPeriodCorrectionTreatment = 'retrospective' | 'prospective';

export function classifyAccountingChange(
  kind: 'prior_period_error' | 'change_in_estimate'
): PriorPeriodCorrectionTreatment {
  return kind === 'prior_period_error' ? 'retrospective' : 'prospective';
}
