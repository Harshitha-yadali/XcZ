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
});
