import { describe, expect, it } from 'vitest';
import {
  scoreSoloStage,
  SOLO_TRAINING_STAGES,
  validateTrainingAccountTree
} from '../src/domain/training.js';

describe('standalone account-tree practice', () => {
  it('provides three distinct steps and keeps solo results out of readiness', () => {
    expect(SOLO_TRAINING_STAGES.map((stage) => stage.id)).toEqual([
      'classification',
      'chart-building',
      'chart-review'
    ]);
    expect(scoreSoloStage(3, 3)).toEqual({
      scorePercent: 100,
      affectsReadiness: false
    });
  });

  it('finds duplicate codes and accounts under incompatible parents', () => {
    expect(
      validateTrainingAccountTree([
        { code: '1', parentCode: null, name: 'Assets', kind: 'asset' },
        { code: '10', parentCode: '1', name: 'Cash', kind: 'asset' },
        { code: '10', parentCode: '1', name: 'Bank', kind: 'asset' },
        { code: '20', parentCode: '1', name: 'Revenue', kind: 'revenue' }
      ])
    ).toEqual({
      valid: false,
      errors: [
        'Duplicate account code: 10',
        'Account 20 is under a parent with a different class.'
      ]
    });
  });
});
