import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
// @ts-expect-error plain JS build script
import { buildRedirects } from '../../scripts/app-redirects.mjs';

const app = readFileSync('src/App.tsx', 'utf-8');
const files = ['/', '/jobs', '/blog', '/blog/a-post', '/tutorials', '/tutorials/x', '/careers'];
const rules: string[] = buildRedirects(app, files).trim().split('\n');
const has = (from: string) => rules.includes(`${from} /app 200`);

describe('buildRedirects', () => {
  it('serves the app for routes that have no file of their own', () => {
    for (const p of ['/profile', '/reset-password', '/unsubscribe', '/admin', '/jobs/*', '/careers/*', '/session/book', '/webinar-details/*']) {
      expect(has(p), p).toBe(true);
    }
  });

  it('never hides a prerendered page behind a rule', () => {
    for (const f of files) {
      const hit = rules.map((r) => r.split(' ')[0]).filter((from) => (from.endsWith('*') ? f.startsWith(from.slice(0, -1)) : from === f));
      expect(hit, f).toEqual([]);
    }
  });

  it('has no catch-all, so unknown addresses reach 404.html', () => {
    expect(rules.some((r) => r.startsWith('/*'))).toBe(false);
  });

  it('stays under the Cloudflare limit of 100 wildcard rules', () => {
    expect(rules.filter((r) => r.includes('*')).length).toBeLessThan(100);
  });
});
