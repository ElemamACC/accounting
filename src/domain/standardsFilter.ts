export type BusinessActivity =
  | 'commercial'
  | 'manufacturing'
  | 'service'
  | 'construction'
  | 'technology';

export interface StandardSummary {
  id: string;
  activityTags: BusinessActivity[];
  standard: string;
  title: { ar: string; en: string };
  fourParts: {
    objective: { ar: string; en: string };
    recognition: { ar: string; en: string };
    presentation: { ar: string; en: string };
    judgements: { ar: string; en: string };
  };
  usGaapComparison?: { ar: string; en: string };
}

export function filterStandardsByActivity(
  standards: StandardSummary[],
  activity: BusinessActivity | 'all'
): StandardSummary[] {
  return activity === 'all'
    ? [...standards]
    : standards.filter((item) => item.activityTags.includes(activity));
}
