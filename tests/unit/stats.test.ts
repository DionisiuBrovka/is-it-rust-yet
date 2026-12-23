import { describe, expect, it } from 'vitest';
import { computeStats } from '../../src/lib/stats';
import type { Status } from '../../src/lib/schema';

const item = (status: Status) => ({ status });

describe('computeStats', () => {
  it('returns zeros for an empty catalog', () => {
    expect(computeStats([])).toEqual({
      total: 0,
      rewritten: 0,
      inProgress: 0,
      partial: 0,
      notYet: 0,
      abandoned: 0,
    });
  });

  it('counts every status exactly once', () => {
    const stats = computeStats([
      item('rewritten'),
      item('rewritten'),
      item('in-progress'),
      item('partial'),
      item('not-yet'),
      item('abandoned'),
    ]);

    expect(stats).toEqual({
      total: 6,
      rewritten: 2,
      inProgress: 1,
      partial: 1,
      notYet: 1,
      abandoned: 1,
    });
  });
});
