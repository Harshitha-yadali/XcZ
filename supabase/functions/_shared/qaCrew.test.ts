import { describe, expect, it } from 'vitest';
import { EXPECTED_CRONS, findBroken, type QaState } from './qaCrew';

const now = new Date('2026-12-06T02:30:00Z');
const healthy: QaState = {
  crons: [...EXPECTED_CRONS],
  missing_objects: [],
  http_errors: [],
  instagram_stuck: 0,
  last_reports: { daily: '2026-12-05T03:30:00Z', competitors: '2026-12-01T03:45:00Z', ceo: '2026-12-01T05:00:00Z', jobs: '2026-12-06T01:05:00Z' },
  funnel: { score_check_start: 10, score_check_done: 8, payment_start: 9, payment_success: 3 },
  workflows: [{ name: 'Instagram Reels', conclusion: 'success', url: 'u' }, { name: 'CI', conclusion: 'failure', url: 'u' }],
};

describe('findBroken', () => {
  it('says nothing when everything works (CI lint failures are ignored)', () => {
    expect(findBroken(healthy, now)).toEqual([]);
  });

  it('names what we found broken on 2026-12-05', () => {
    const broken = findBroken({
      ...healthy,
      crons: EXPECTED_CRONS.filter((c) => c !== 'ceo-crew'),
      missing_objects: ['public.offers'],
      http_errors: [{ status: 401, body: '{"code":"UNAUTHORIZED_INVALID_JWT_FORMAT","message":"Invalid JWT"}', n: 7 }],
      instagram_stuck: 57,
      workflows: [{ name: 'Instagram Reels', conclusion: 'failure', url: 'u' }],
    }, now).join('\n');
    expect(broken).toMatch(/"ceo-crew" is missing/);
    expect(broken).toMatch(/public.offers is missing/);
    expect(broken).toMatch(/--no-verify-jwt/);
    expect(broken).toMatch(/57 Instagram reels/);
    expect(broken).toMatch(/"Instagram Reels" failed/);
  });

  it('spots late crew reports and broken tools', () => {
    const old = new Date(now.getTime() - 30 * 3600_000).toISOString();
    const broken = findBroken({ ...healthy, last_reports: { ...healthy.last_reports, daily: old }, funnel: { score_check_start: 20, score_check_done: 1 } }, now).join('\n');
    expect(broken).toMatch(/Growth crew daily note last reported 30 hours ago/);
    expect(broken).toMatch(/Score checker: 20 people started, only 1/);
  });

  it('does not flag a crew that has never reported yet', () => {
    const broken = findBroken({ ...healthy, last_reports: { daily: healthy.last_reports.daily, jobs: healthy.last_reports.jobs } }, now).join('\n');
    expect(broken).not.toMatch(/CEO crew|Competitor watch/);
  });
});
