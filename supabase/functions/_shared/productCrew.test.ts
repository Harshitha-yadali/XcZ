import { describe, expect, it } from 'vitest';
import { findProblems } from './productCrew';

const nums = (funnel: Record<string, number>, started = 0, paid = 0) =>
  ({ funnel, payments: { started, paid, failed: 0, revenue_inr: 0 } });
const up = [{ path: '/', ok: true, detail: '' }];

describe('findProblems', () => {
  it('quiet healthy site: no alert', () => {
    expect(findProblems(up, nums({}, 2, 0), nums({ home_view: 40, score_check_view: 10 }))).toEqual([]);
  });

  it('flags a down page, unpaid checkouts and a dead score checker', () => {
    const out = findProblems(
      [{ path: '/pricing', ok: false, detail: 'HTTP 502' }, ...up],
      nums({}, 6, 0),
      nums({ score_check_view: 45, optimizer_view: 5 }),
    );
    expect(out).toHaveLength(3);
    expect(out[0]).toContain('/pricing');
    expect(out[1]).toContain('6 checkouts');
    expect(out[2]).toContain('45 views');
  });

  it('no events at all means tracking or site is broken', () => {
    expect(findProblems(up, nums({}), nums({}))[0]).toContain('no events');
  });
});
