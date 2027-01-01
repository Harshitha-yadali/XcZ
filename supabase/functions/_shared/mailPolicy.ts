// What a failed send means, and when a bulk run must stop. Pure, so it can be tested.
export type MailKind = 'transactional' | 'internal' | 'bulk';
export type MailList = 'marketing' | 'job_alerts';
export type FailedOutcome = 'retry' | 'uncertain' | 'recipient_rejected' | 'provider_blocked';

const ACCOUNT_REFUSED = /outbound sending|sending (is |has been )?(disabled|suspended|blocked)|disabled by user|account (is |has been )?(disabled|suspended|blocked|locked)|mailbox (is )?(disabled|suspended)|sender address rejected/i;

/** Reads a nodemailer error. */
export function classifySmtpError(error: unknown): FailedOutcome {
  const e = (error ?? {}) as { code?: string; responseCode?: number; response?: string; command?: string; message?: string };
  const text = `${e.response ?? ''} ${e.message ?? ''}`;
  const code = e.responseCode ?? 0;
  if (ACCOUNT_REFUSED.test(text) && !(code >= 400 && code < 500)) return 'provider_blocked';
  if (code >= 400 && code < 500) return 'retry';
  if (e.code === 'EAUTH') return 'provider_blocked';
  if (code >= 500) {
    // RCPT TO and 5.1.x / 5.2.x are about the address; anything else is about us or the mail.
    return e.command === 'RCPT TO' || /\b5\.[12]\.\d/.test(text) ? 'recipient_rejected' : 'provider_blocked';
  }
  // Not the server we trust: nothing was sent, and nothing should be until a person looks.
  if (/certificate|altnames/i.test(text)) return 'provider_blocked';
  // Never connected, so nothing was sent.
  if (/ECONNREFUSED|ENOTFOUND|EAI_AGAIN|Connection timeout|Greeting never received/i.test(text) || e.code === 'EDNS' || e.code === 'ETLS') return 'retry';
  return 'uncertain'; // the line dropped: the mail may have gone out
}

/** The server asks us to slow down; more mail now makes it worse. */
export const isRateLimited = (error: string) => /rate.?limit|too many|try again later|\b421\b/i.test(error);

// The reason applies to every mail, not just this one, so a run must stop.
const STOPS_RUN = new Set(['blocked', 'bulk_paused', 'daily_cap', 'ledger_unavailable', 'provider_blocked', 'no_smtp']);
export const stopsRun = (reason: string, error = '') => STOPS_RUN.has(reason) || isRateLimited(error);

/** Reasons after which this mail must not be tried again. */
export const isFinal = (reason?: string) =>
  ['duplicate', 'uncertain', 'failed', 'recipient_rejected', 'unsubscribed', 'not_allowed'].includes(reason ?? '');

const IST = 5.5 * 3600_000;
/** Today in India, for keys that allow one mail a day. */
export const istDate = (now = Date.now()) => new Date(now + IST).toISOString().slice(0, 10);

/** Whether a digest subscriber is due: once a day, or once a week. */
export function digestDue(frequency: string, lastSentAt: string | null, now = Date.now()): boolean {
  if (!lastSentAt) return true;
  const hours = (now - Date.parse(lastSentAt)) / 3600_000;
  return hours >= (frequency === 'weekly' ? 6.5 * 24 : 20);
}

const UNSUBSCRIBE_API = 'https://red-sky-a122.harshithayadali30.workers.dev/functions/v1/marketing-unsubscribe';
export function unsubscribeLinks(userId: string, token: string, list: MailList) {
  const q = `u=${userId}&t=${token}${list === 'job_alerts' ? '&l=job_alerts' : ''}`;
  return { page: `https://primoboostai.in/unsubscribe?${q}`, oneClick: `${UNSUBSCRIBE_API}?${q}` };
}

/** Adds a working unsubscribe line to a bulk mail that has none. */
export function withUnsubscribe(html: string, page: string): string {
  if (html.includes('/unsubscribe?')) return html;
  const line = `<p style="text-align:center;font:12px Arial,sans-serif;color:#64748B;margin:16px 0"><a href="${page.replace(/&/g, '&amp;')}" style="color:#64748B">Unsubscribe</a></p>`;
  return /<\/body>/i.test(html) ? html.replace(/<\/body>/i, () => `${line}</body>`) : html + line;
}
