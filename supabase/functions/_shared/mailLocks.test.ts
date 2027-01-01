import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// These take the recipient (or the whole audience) from the request, so an
// unlocked one lets anyone send spam from our mailbox.
const ADMIN_ONLY = [
  'test-email', 'send-job-digest-email', 'send-win-back-email', 'send-admin-job-update-email',
  'send-blog-post-notification-email', 'notify-new-job', 'process-email-queue',
];
const root = join(process.cwd(), 'supabase/functions');
const read = (name: string) => readFileSync(join(root, name, 'index.ts'), 'utf8');

describe('mail functions are locked', () => {
  it('fails closed for all sends and verifies SMTP certificates', () => {
    const code = readFileSync(join(root, '_shared/emailService.ts'), 'utf8');
    expect(code).toContain('rejectUnauthorized: true');
    expect(code).toContain('requireTLS: !this.config.secure');
    expect(code).not.toContain('rejectUnauthorized: false');
    expect(code).toMatch(/if \(ledgerError\) \{[\s\S]*?return no\('ledger_unavailable'\);/);
    expect(code).not.toContain("if (kind === 'bulk') return no('ledger_unavailable')");
    const migration = readFileSync(join(process.cwd(), 'supabase/migrations/20261231130000_mail_safety.sql'), 'utf8');
    expect(migration).toContain("if not found then return 'ledger_unavailable'; end if;");
  });

  it.each(ADMIN_ONLY)('%s refuses non-admins before reading the request', (name) => {
    const code = read(name);
    const lock = code.indexOf('await denyUnlessServiceOrAdmin(req');
    expect(lock).toBeGreaterThan(-1);
    expect(code.slice(lock)).toMatch(/if \(deny\) return deny;/);
    const body = code.indexOf('req.json()');
    if (body > -1) expect(lock).toBeLessThan(body);
  });

  it('every function that sends mail checks its caller', () => {
    const open = readdirSync(root)
      .filter((d) => existsSync(join(root, d, 'index.ts')))
      .filter((d) => /emailService\.ts/.test(read(d)))
      .filter((d) => !/getCaller|denyUnlessServiceOrAdmin|auth\.getUser|_SECRET/.test(read(d)));
    expect(open).toEqual([]);
  });

  // Bulk mail is capped, stops on a block and carries an unsubscribe link. A new sender must pick a side here.
  it('every sender is known to be bulk or not', () => {
    const BULK = [
      'notify-new-job', 'process-email-queue', 'send-admin-job-update-email', 'send-blog-post-notification-email',
      'send-checkout-reminder', 'send-job-digest-email', 'send-job-marketing', 'send-win-back-email',
    ];
    const NOT_BULK = [
      'apply-mail-inbound', 'auto-apply-submit', 'ceo-crew', 'check-job-links', 'competitor-watch', 'growth-crew',
      'jobs-crew', 'qa-crew', 'sales-crew', 'send-redemption-email', 'send-referral-submission-email',
      'send-session-booking-email', 'send-session-cancellation-email', 'send-webinar-confirmation-email',
      'send-welcome-email', 'site-health', 'support-ticket', 'test-email',
    ];
    const senders = readdirSync(root).filter((d) => existsSync(join(root, d, 'index.ts')) && /emailService\.ts/.test(read(d)));
    expect(senders.sort()).toEqual([...BULK, ...NOT_BULK].sort());
    for (const name of BULK) expect(read(name), name).toMatch(/kind: [^,\n]*'bulk'|'bulk' as const/);
  });
});
