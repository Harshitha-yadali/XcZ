import nodemailer from 'npm:nodemailer@7.0.10';
import { createClient } from 'npm:@supabase/supabase-js@2';
import { unsubscribeToken } from './marketingEmail.ts';
import { classifySmtpError, isRateLimited, stopsRun, unsubscribeLinks, withUnsubscribe, type MailKind, type MailList } from './mailPolicy.ts';

export interface EmailConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  from: string;
}

export interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
  /** 'bulk' is anything the person did not just ask for; it needs list, userId and key. */
  kind?: MailKind;
  list?: MailList;
  userId?: string;
  /** Names this mail, so it can only be sent once (e.g. purchase:<transaction id>). */
  key?: string;
}

export interface SendResult {
  success: boolean;
  messageId?: string;
  error?: string;
  /** Why it was not sent now (see claim_mail_send), or 'duplicate' when it already was. */
  reason?: string;
  duplicate?: boolean;
  /** A bulk run must end here. */
  stop?: boolean;
}

interface EmailServiceOptions {
  adminBypass?: boolean;
  mockIfNoSmtp?: boolean;
}

export class EmailService {
  private transporter: any;
  private config: EmailConfig;
  private adminBypass: boolean = false;
  private mockIfNoSmtp: boolean = false;

  constructor(config?: EmailConfig, options?: EmailServiceOptions) {
    this.config = config || {
      host: Deno.env.get('SMTP_HOST') || 'smtp.gmail.com',
      port: parseInt(Deno.env.get('SMTP_PORT') || '587'),
      secure: Deno.env.get('SMTP_PORT') === '465',
      user: Deno.env.get('SMTP_USER') || '',
      pass: Deno.env.get('SMTP_PASS') || '',
      from: Deno.env.get('SMTP_FROM') || Deno.env.get('SMTP_USER') || 'noreply@primoboostai.in'
    };

    this.adminBypass = !!options?.adminBypass;
    this.mockIfNoSmtp = options?.mockIfNoSmtp ?? false;

    this.transporter = nodemailer.createTransport({
      host: this.config.host,
      port: this.config.port,
      secure: this.config.secure,
      // Never hand over the password on a line that is not encrypted.
      requireTLS: !this.config.secure,
      auth: {
        user: this.config.user,
        pass: this.config.pass,
      },
      tls: {
        rejectUnauthorized: true,
      },
      // The defaults (2 and 10 minutes) outlive an edge function.
      connectionTimeout: 15_000,
      greetingTimeout: 15_000,
      socketTimeout: 30_000,
    });
  }

  /**
   * Every mail asks the ledger first (claim_mail_send): sent already, too many for this
   * person, unsubscribed, or the provider refusing us. If the ledger itself is down, every send
   * waits.
   */
  async sendEmail(options: EmailOptions): Promise<SendResult> {
    const kind = options.kind ?? 'transactional';
    const no = (reason: string, error = `Not sent: ${reason}`): SendResult => ({ success: false, reason, error, stop: stopsRun(reason, error) });

    if (!this.config.user || !this.config.pass) {
      if (this.adminBypass && this.mockIfNoSmtp) {
        console.warn('Admin bypass: Mock email send (no SMTP configured)');
        return { success: true, messageId: `mock-${Date.now()}` };
      }
      console.warn('SMTP credentials not configured, email will not be sent');
      return no('no_smtp', 'SMTP credentials not configured');
    }
    if (kind === 'bulk' && !(options.list && options.userId && options.key)) return no('not_allowed');

    const key = options.key ?? crypto.randomUUID();
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const ledger = createClient(Deno.env.get('SUPABASE_URL')!, serviceKey);
    const { data: decision, error: ledgerError } = await ledger.rpc('claim_mail_send', {
      p_key: key, p_recipient: options.to, p_kind: kind, p_list: options.list ?? null, p_user_id: options.userId ?? null,
    });
    if (ledgerError) {
      console.error('mail_ledger_unavailable', ledgerError.message);
      return no('ledger_unavailable');
    } else if (decision === 'duplicate') {
      return { success: true, duplicate: true, reason: 'duplicate' };
    } else if (decision !== 'send') {
      console.warn('mail_not_sent', { kind, reason: decision });
      return no(String(decision));
    }
    const finish = async (outcome: string, error?: string) => {
      if (ledgerError) return;
      const { error: failed } = await ledger.rpc('finish_mail_send', { p_key: key, p_outcome: outcome, p_error: error ?? null });
      if (failed) console.error('mail_ledger_finish_failed', { key, outcome }, failed.message);
    };

    let html = options.html;
    let headers: Record<string, string> = {};
    if (kind === 'bulk') {
      const links = unsubscribeLinks(options.userId!, await unsubscribeToken(options.userId!, serviceKey), options.list!);
      html = withUnsubscribe(html, links.page);
      headers = {
        'List-Unsubscribe': `<${links.oneClick}>`,
        'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
        'Precedence': 'bulk',
      };
    }
    // The same mail always has the same id, so mail apps can drop a repeat.
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key)));
    const messageId = `<${[...hash.slice(0, 16)].map((b) => b.toString(16).padStart(2, '0')).join('')}@${this.config.from.split('@')[1] || 'primoboostai.in'}>`;

    // Bulk gets one try a run; the next run retries what is safe to retry.
    for (let attempt = 1; ; attempt++) {
      try {
        const info = await this.transporter.sendMail({
          from: `"PrimoBoost AI" <${this.config.from}>`,
          to: options.to,
          ...(options.replyTo ? { replyTo: options.replyTo } : {}),
          subject: options.subject,
          html,
          text: options.text || this.stripHtml(html),
          messageId,
          headers: {
            ...headers,
            'X-Auto-Response-Suppress': 'OOF, DR, RN, NRN, AutoReply',
            'X-Mailer': 'PrimoBoost AI Mail Service',
          },
        });
        await finish('sent');
        return { success: true, messageId: info.messageId };
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Failed to send email';
        let outcome = classifySmtpError(error);
        if (kind !== 'bulk') {
          const temporary = outcome === 'retry' || outcome === 'uncertain';
          // A dropped line may mean it went out: one more try, under the same id.
          if (temporary && attempt < (outcome === 'uncertain' ? 2 : 3) && !isRateLimited(message)) {
            await new Promise((r) => setTimeout(r, 1000 * 3 ** (attempt - 1)));
            continue;
          }
          if (outcome === 'uncertain') outcome = 'retry';
        }
        console.error('mail_failed', { kind, outcome, error: message });
        await finish(outcome, message);
        return no(outcome, message);
      }
    }
  }

  async verifyConnection(): Promise<boolean> {
    try {
      if (this.adminBypass) {
        console.log('Admin bypass: Skipping SMTP connection verification');
        return true;
      }
      await this.transporter.verify();
      console.log('SMTP connection verified successfully');
      return true;
    } catch (error) {
      console.error('SMTP connection verification failed:', error);
      return false;
    }
  }

  private stripHtml(html: string): string {
    return html
      .replace(/<style[^>]*>.*<\/style>/gm, '')
      .replace(/<script[^>]*>.*<\/script>/gm, '')
      .replace(/<[^>]+>/gm, '')
      .replace(/\s+/g, ' ')
      .trim();
  }
}

export async function logEmailSend(
  supabase: any,
  userId: string,
  emailType: string,
  recipientEmail: string,
  subject: string,
  status: 'sent' | 'failed',
  errorMessage?: string
): Promise<void> {
  try {
    const { error } = await supabase.from('email_logs').insert({
      user_id: userId,
      email_type: emailType,
      recipient_email: recipientEmail,
      subject: subject,
      status: status,
      error_message: errorMessage,
      sent_at: status === 'sent' ? new Date().toISOString() : null
    });
    if (error) console.error('Error logging email send:', error.message);
  } catch (error) {
    console.error('Error logging email send:', error);
  }
}

export function replaceTemplateVariables(template: string, variables: Record<string, any>): string {
  let result = template;
  for (const [key, value] of Object.entries(variables)) {
    const regex = new RegExp(`{{\\s*${key}\\s*}}`, 'g');
    result = result.replace(regex, String(value));
  }
  return result;
}
