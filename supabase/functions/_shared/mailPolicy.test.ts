import { describe, expect, it } from 'vitest';
import { classifySmtpError, digestDue, istDate, stopsRun, unsubscribeLinks, withUnsubscribe } from './mailPolicy';
import { orderLooksPaid } from './checkoutReminder';

const smtp = (responseCode: number, message: string, command?: string, code?: string) =>
  classifySmtpError(Object.assign(new Error(message), { responseCode, command, code }));

describe('mail policy', () => {
  it('tells a suspended account from a dead address and a busy server', () => {
    expect(smtp(554, '5.7.1 Outbound sending disabled', 'MAIL FROM')).toBe('provider_blocked');
    expect(smtp(550, 'Account suspended', 'RCPT TO')).toBe('provider_blocked');
    expect(smtp(535, '5.7.8 authentication failed', 'AUTH PLAIN', 'EAUTH')).toBe('provider_blocked');
    expect(smtp(550, '5.1.1 no such user', 'RCPT TO')).toBe('recipient_rejected');
    expect(smtp(451, '4.7.1 Ratelimit exceeded')).toBe('retry');
    expect(classifySmtpError(new Error('connect ECONNREFUSED'))).toBe('retry');
    expect(classifySmtpError(new Error('unable to verify the first certificate'))).toBe('provider_blocked');
    expect(classifySmtpError(new Error("Hostname/IP does not match certificate's altnames"))).toBe('provider_blocked');
    expect(classifySmtpError(new Error('Connection closed unexpectedly'))).toBe('uncertain');
  });

  it('stops a run for anything that applies to every mail', () => {
    for (const r of ['provider_blocked', 'blocked', 'bulk_paused', 'daily_cap', 'ledger_unavailable']) expect(stopsRun(r)).toBe(true);
    expect(stopsRun('retry', '451 Ratelimit exceeded')).toBe(true);
    for (const r of ['recipient_rejected', 'recipient_cap', 'unsubscribed']) expect(stopsRun(r)).toBe(false);
  });

  it('spaces digests and names the day in India', () => {
    const now = Date.parse('2026-12-31T20:00:00Z');
    const ago = (h: number) => new Date(now - h * 3600_000).toISOString();
    expect(istDate(now)).toBe('2027-01-01');
    expect(digestDue('daily', null, now)).toBe(true);
    expect(digestDue('daily', ago(8), now)).toBe(false);
    expect(digestDue('daily', ago(24), now)).toBe(true);
    expect(digestDue('weekly', ago(48), now)).toBe(false);
    expect(digestDue('weekly', ago(168), now)).toBe(true);
  });

  it('adds one unsubscribe link', () => {
    const { page } = unsubscribeLinks('u1', 'tok', 'job_alerts');
    const once = withUnsubscribe('<body>Hi</body>', page);
    expect(once).toContain('/unsubscribe?u=u1&amp;t=tok&amp;l=job_alerts');
    expect(withUnsubscribe(once, page)).toBe(once);
  });
});

it('treats captured, held or refunded money as paid', () => {
  expect(orderLooksPaid({ status: 'created', amount_paid: 0 }, { items: [{ status: 'failed' }] })).toBe(false);
  expect(orderLooksPaid({ status: 'paid' }, {})).toBe(true);
  expect(orderLooksPaid({ amount_paid: 100 }, {})).toBe(true);
  for (const status of ['authorized', 'captured', 'refunded']) expect(orderLooksPaid({ status: 'attempted' }, { items: [{ status }] })).toBe(true);
});
