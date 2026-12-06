import { describe, expect, it } from 'vitest';
import { factsText, failReasonsText, planRun, reportHtml } from './growthCrew';

describe('planRun', () => {
  it('Saturday 09:00 IST covers Friday IST, full day', () => {
    const p = planRun(new Date('2026-12-05T03:30:00Z'));
    expect(p.mode).toBe('daily');
    expect(p.from.toISOString()).toBe('2026-12-03T18:30:00.000Z');
    expect(p.to.toISOString()).toBe('2026-12-04T18:30:00.000Z');
    expect(p.prevFrom.toISOString()).toBe('2026-12-02T18:30:00.000Z');
    expect(p.label).toBe('2026-12-04');
  });

  it('Monday IST runs weekly over the last Mon-Sun', () => {
    const p = planRun(new Date('2026-12-07T03:30:00Z'));
    expect(p.mode).toBe('weekly');
    expect(p.from.toISOString()).toBe('2026-11-29T18:30:00.000Z');
    expect(p.to.toISOString()).toBe('2026-12-06T18:30:00.000Z');
    expect(p.label).toBe('2026-11-30 to 2026-12-06');
  });

  it('Sunday 20:00 UTC is already Monday in IST', () => {
    expect(planRun(new Date('2026-12-06T20:00:00Z')).mode).toBe('weekly');
  });
});

describe('factsText / reportHtml', () => {
  it('shows both periods and escapes html', () => {
    const plan = planRun(new Date('2026-12-05T03:30:00Z'));
    const t = factsText(plan,
      { funnel: { signup: 83, odd_event: 2 }, payments: { started: 20, paid: 6, failed: 9, revenue_inr: 295 } },
      { funnel: { signup: 70 }, payments: { started: 0, paid: 0, failed: 0, revenue_inr: 0 } }, '');
    expect(t).toContain('signup: 83 (before: 70)');
    expect(t).toContain('odd_event: 2 (before: 0)');
    expect(t).toContain('success rate 30% (before n/a)');
    expect(t).toContain('costs known: unknown');
    expect(reportHtml('x', '**a** <script>')).toContain('<b>a</b> &lt;script&gt;');
  });
  it('explains payment_failed reasons so cancels are not called failures', () => {
    const t = failReasonsText({ cancelled: 5, order_failed: 1 });
    expect(t).toContain('cancelled 5 (person closed the Razorpay window, not a failure)');
    expect(t).toContain('Real failures: 1.');
    expect(failReasonsText({})).toBe('payment_failed events: none.');
  });
});
