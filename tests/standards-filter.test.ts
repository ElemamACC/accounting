import { describe, expect, it } from 'vitest';
import { filterStandardsByActivity, type StandardSummary } from '../src/domain/standardsFilter.js';

const standards: StandardSummary[] = [
  {
    id: 'ias-2', standard: 'IAS 2', title: { ar: 'المخزون', en: 'Inventories' },
    activityTags: ['commercial', 'manufacturing'],
    fourParts: {
      objective: { ar: 'هدف', en: 'Objective' },
      recognition: { ar: 'اعتراف', en: 'Recognition' },
      presentation: { ar: 'عرض', en: 'Presentation' },
      judgements: { ar: 'حكم', en: 'Judgement' }
    }
  },
  {
    id: 'ifrs-15', standard: 'IFRS 15', title: { ar: 'الإيرادات', en: 'Revenue' },
    activityTags: ['service', 'construction'],
    fourParts: {
      objective: { ar: 'هدف', en: 'Objective' },
      recognition: { ar: 'اعتراف', en: 'Recognition' },
      presentation: { ar: 'عرض', en: 'Presentation' },
      judgements: { ar: 'حكم', en: 'Judgement' }
    }
  }
];

describe('standards activity filtering', () => {
  it('returns only standards tagged for the chosen activity', () => {
    expect(filterStandardsByActivity(standards, 'manufacturing').map((item) => item.id))
      .toEqual(['ias-2']);
    expect(filterStandardsByActivity(standards, 'all')).toHaveLength(2);
  });
});
