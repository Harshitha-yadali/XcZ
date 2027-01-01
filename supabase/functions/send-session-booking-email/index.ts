import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from 'npm:@supabase/supabase-js@2';
import { EmailService, logEmailSend } from '../_shared/emailService.ts';
import { denied, getCaller } from '../_shared/auth.ts';
import { SESSION_RESUME_BUCKET_ID, SESSION_RESUME_TTL_SECONDS } from '../_shared/sessionResumeStorage.ts';

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface BookingEmailRequest {
  bookingId: string;
  userId?: string;
  recipientEmail: string;
  recipientName: string;
  recipientPhone?: string;
  serviceTitle: string;
  bookingDate: string;
  bookingDateIso?: string;
  slotLabel: string;
  bookingCode: string;
  bonusCredits: number;
  scoreCheckCredits?: number;
  meetLink?: string;
  preparationNotes?: string;
  resumeFileName?: string;
  resumeStoragePath?: string;
  resumeFileUrl?: string;
  sendClientConfirmation?: boolean;
  sendMentorNotification?: boolean;
  queueReminder?: boolean;
}

function escapeHtml(value?: string): string {
  return (value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatMultilineText(value?: string): string {
  if (!value?.trim()) {
    return 'Not provided';
  }

  return escapeHtml(value.trim()).replace(/\r?\n/g, '<br />');
}

function getReminderScheduleIso(bookingDateIso?: string, bookingDateLabel?: string): string | null {
  if (bookingDateIso) {
    const parts = bookingDateIso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (parts) {
      const [, year, month, day] = parts;
      return new Date(
        Date.UTC(Number(year), Number(month) - 1, Number(day) - 1, 3, 30, 0, 0),
      ).toISOString();
    }
  }

  const parsedDate = new Date(bookingDateLabel || '');
  if (isNaN(parsedDate.getTime())) {
    return null;
  }

  parsedDate.setDate(parsedDate.getDate() - 1);
  parsedDate.setHours(9, 0, 0, 0);
  return parsedDate.toISOString();
}

function getSessionSuggestionMessage(data: BookingEmailRequest): string {
  if (data.bonusCredits > 0 && (data.scoreCheckCredits || 0) > 0) {
    return 'Keep your resume and target job description ready so you can apply mentor feedback in Resume Optimizer and then validate the updated version in Score Checker.';
  }

  if (data.bonusCredits > 0) {
    return 'Keep your resume, target job description, and newly added JD optimization credits ready so you can act on mentor feedback immediately after the session.';
  }

  if ((data.scoreCheckCredits || 0) > 0) {
    return 'Keep your latest resume ready so you can use the new Score Checker credits right after the session.';
  }

  return 'Keep your latest resume, target job description, and 2-3 priority questions ready so the session can move quickly into specific advice.';
}

function buildClientConfirmationHtml(data: BookingEmailRequest, siteUrl: string): string {
  const suggestionMessage = getSessionSuggestionMessage(data);

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Session Booking Confirmed</title>
  <style>
    body { font-family: 'Arial', sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f0fdf4; }
    .container { background: white; border-radius: 16px; padding: 40px; box-shadow: 0 10px 30px rgba(0, 0, 0, 0.08); }
    .header { text-align: center; margin-bottom: 30px; }
    .header h1 { margin: 0; font-size: 28px; font-weight: bold; color: #065f46; }
    .success-badge { display: inline-block; background: #10b981; color: white; padding: 8px 20px; border-radius: 20px; font-weight: bold; font-size: 14px; margin-bottom: 20px; }
    .greeting { font-size: 16px; margin-bottom: 20px; color: #555; }
    .session-details { background: linear-gradient(135deg, #059669 0%, #0d9488 100%); color: white; padding: 28px; border-radius: 12px; margin: 24px 0; }
    .session-details h2 { margin: 0 0 18px 0; font-size: 22px; }
    .detail-row { margin: 12px 0; font-size: 15px; }
    .detail-row strong { display: inline-block; min-width: 110px; }
    .bonus-box { background: #fffbeb; border: 1px solid #fbbf24; border-radius: 10px; padding: 16px 20px; margin: 20px 0; text-align: center; }
    .bonus-box p { margin: 0; color: #92400e; font-weight: 600; font-size: 15px; }
    .instructions { background: #f0fdf4; border-left: 4px solid #10b981; padding: 18px; border-radius: 8px; margin: 20px 0; }
    .instructions h3 { margin-top: 0; color: #065f46; font-size: 16px; }
    .instructions ul { margin: 10px 0; padding-left: 20px; }
    .instructions li { margin: 8px 0; font-size: 14px; color: #374151; }
    .cta-button { display: inline-block; background: linear-gradient(135deg, #059669 0%, #0d9488 100%); color: white; padding: 14px 36px; border-radius: 8px; text-decoration: none; font-weight: bold; font-size: 15px; margin: 10px 5px; }
    .footer { text-align: center; margin-top: 36px; padding-top: 20px; border-top: 2px solid #e5e7eb; color: #6b7280; font-size: 13px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="success-badge">Booking Confirmed</div>
      <h1>Your Session is Booked!</h1>
    </div>

    <div class="greeting">
      <p>Hi ${data.recipientName},</p>
      <p>Great news! Your 1:1 mentoring session has been successfully booked and confirmed. Here are your session details:</p>
    </div>

    <div class="session-details">
      <h2>${data.serviceTitle}</h2>
      <div class="detail-row"><strong>Date:</strong> ${data.bookingDate}</div>
      <div class="detail-row"><strong>Time:</strong> ${data.slotLabel}</div>
      <div class="detail-row"><strong>Booking Code:</strong> ${data.bookingCode}</div>
    </div>


    ${data.bonusCredits > 0 || (data.scoreCheckCredits || 0) > 0 ? `
    <div class="bonus-box">
      ${data.bonusCredits > 0 ? `<p>+${data.bonusCredits} JD Optimization Credits added to your account!</p>` : ''}
      ${(data.scoreCheckCredits || 0) > 0 ? `<p style="margin-top: ${data.bonusCredits > 0 ? '8px' : '0'};">+${data.scoreCheckCredits} Resume Score Check credits added to your account!</p>` : ''}
    </div>
    ` : ''}

    <div class="instructions">
      <h3>How to Prepare:</h3>
      <ul>
        <li><strong>Save this email</strong> - Keep your booking code handy</li>
        <li><strong>Prepare your resume & JD</strong> - Have them ready for the session</li>
        <li><strong>List your questions</strong> - Make the most of your time with the mentor</li>
        <li><strong>Be on time</strong> - Join at the scheduled time for the full session</li>
        <li><strong>Stable internet</strong> - Ensure a reliable connection for a smooth experience</li>
      </ul>
    </div>

    <div class="instructions" style="border-left-color: #2563eb; background: #eff6ff;">
      <h3 style="color: #1d4ed8;">Suggested Next Step:</h3>
      <p>${suggestionMessage}</p>
    </div>

    <div style="text-align: center; margin: 28px 0;">
      ${data.meetLink ? `
      <a href="${data.meetLink}" style="display: inline-block; background: linear-gradient(135deg, #2563eb 0%, #3b82f6 100%); color: white; padding: 16px 40px; border-radius: 10px; text-decoration: none; font-weight: bold; font-size: 16px; letter-spacing: 0.5px;">Join Meeting</a>
      <p style="margin: 12px 0 0 0; font-size: 12px; color: #6b7280; word-break: break-all;">${data.meetLink}</p>
      ` : `
      <a href="${siteUrl}/my-bookings" class="cta-button">View My Bookings</a>
      `}
    </div>

    <div class="footer">
      <p><strong>Need to reschedule or have questions?</strong></p>
      <p>Visit your bookings page or contact us at <a href="mailto:primoboostai@gmail.com" style="color: #059669;">primoboostai@gmail.com</a></p>
      <p style="margin-top: 16px;">Best regards,<br><strong>PrimoBoost AI Team</strong></p>
    </div>
  </div>
</body>
</html>`;
}

function buildMentorNotificationHtml(data: BookingEmailRequest): string {
  const clientPhone = data.recipientPhone?.trim()
    ? escapeHtml(data.recipientPhone)
    : 'Not provided';
  const preparationNotes = formatMultilineText(data.preparationNotes);
  const safeResumeFileName = data.resumeFileName?.trim()
    ? escapeHtml(data.resumeFileName)
    : 'Resume PDF';

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Session Preparation Received</title>
  <style>
    body { font-family: 'Arial', sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #eff6ff; }
    .container { background: white; border-radius: 16px; padding: 40px; box-shadow: 0 10px 30px rgba(0, 0, 0, 0.08); }
    .header { text-align: center; margin-bottom: 24px; }
    .header h1 { margin: 0; font-size: 24px; color: #1e40af; }
    .badge { display: inline-block; background: #2563eb; color: white; padding: 6px 16px; border-radius: 16px; font-weight: bold; font-size: 13px; margin-bottom: 16px; }
    .details-card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 24px; margin: 20px 0; }
    .detail-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #e2e8f0; font-size: 14px; }
    .detail-row:last-child { border-bottom: none; }
    .label { font-weight: 600; color: #475569; }
    .value { color: #1e293b; }
    .brief-card { background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 10px; padding: 20px; margin: 20px 0; }
    .brief-card h2 { margin: 0 0 12px 0; font-size: 18px; color: #1d4ed8; }
    .resume-card { background: #f0fdf4; border: 1px solid #86efac; border-radius: 10px; padding: 20px; margin: 20px 0; }
    .resume-link { display: inline-block; margin-top: 10px; background: #059669; color: white !important; padding: 12px 18px; border-radius: 8px; text-decoration: none; font-weight: 600; }
    .footer { text-align: center; margin-top: 28px; color: #6b7280; font-size: 13px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="badge">Session Brief</div>
      <h1>Upcoming Session Preparation Received</h1>
    </div>

    <p style="color: #555; font-size: 15px;">A client has completed the pre-session brief for an upcoming mentoring session. Please review the details below and be ready at the scheduled time.</p>

    <div class="details-card">
      <div class="detail-row"><span class="label">Service</span><span class="value">${escapeHtml(data.serviceTitle)}</span></div>
      <div class="detail-row"><span class="label">Client Name</span><span class="value">${escapeHtml(data.recipientName)}</span></div>
      <div class="detail-row"><span class="label">Client Email</span><span class="value">${escapeHtml(data.recipientEmail)}</span></div>
      <div class="detail-row"><span class="label">Client Phone</span><span class="value">${clientPhone}</span></div>
      <div class="detail-row"><span class="label">Date</span><span class="value">${escapeHtml(data.bookingDate)}</span></div>
      <div class="detail-row"><span class="label">Time Slot</span><span class="value">${escapeHtml(data.slotLabel)}</span></div>
      <div class="detail-row"><span class="label">Booking Code</span><span class="value">${escapeHtml(data.bookingCode)}</span></div>
      ${data.meetLink ? `<div class="detail-row"><span class="label">Meet Link</span><span class="value"><a href="${data.meetLink}" style="color: #2563eb;">${escapeHtml(data.meetLink)}</a></span></div>` : ''}
    </div>

    <div class="brief-card">
      <h2>Why The Client Joined</h2>
      <p style="margin: 0; color: #1e3a8a; font-size: 14px;">${preparationNotes}</p>
    </div>

    <div class="resume-card">
      <h2 style="margin: 0 0 10px 0; font-size: 18px; color: #166534;">Resume PDF</h2>
      <p style="margin: 0; color: #166534; font-size: 14px;">${safeResumeFileName}</p>
      ${data.resumeFileUrl ? `<a class="resume-link" href="${data.resumeFileUrl}">Open Resume PDF</a><p style="margin: 10px 0 0 0; color: #166534; font-size: 12px;">Secure link available for 24 hours.</p>` : '<p style="margin: 10px 0 0 0; color: #166534; font-size: 14px;">No resume link was attached.</p>'}
    </div>

    <div class="footer">
      <p>This is an automated mentor briefing from PrimoBoost AI.</p>
    </div>
  </div>
</body>
</html>`;
}

function buildReminderHtml(data: BookingEmailRequest, siteUrl: string): string {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Session Reminder</title>
  <style>
    body { font-family: 'Arial', sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #fefce8; }
    .container { background: white; border-radius: 16px; padding: 40px; box-shadow: 0 10px 30px rgba(0, 0, 0, 0.08); }
    .header { text-align: center; margin-bottom: 24px; }
    .header h1 { margin: 0; font-size: 26px; color: #92400e; }
    .reminder-badge { display: inline-block; background: #f59e0b; color: white; padding: 8px 20px; border-radius: 20px; font-weight: bold; font-size: 14px; margin-bottom: 16px; }
    .session-details { background: linear-gradient(135deg, #d97706 0%, #f59e0b 100%); color: white; padding: 24px; border-radius: 12px; margin: 20px 0; }
    .session-details h2 { margin: 0 0 14px 0; font-size: 20px; }
    .detail-row { margin: 10px 0; font-size: 15px; }
    .detail-row strong { display: inline-block; min-width: 110px; }
    .checklist { background: #fffbeb; border-left: 4px solid #f59e0b; padding: 18px; border-radius: 8px; margin: 20px 0; }
    .checklist h3 { margin-top: 0; color: #92400e; font-size: 16px; }
    .checklist ul { margin: 10px 0; padding-left: 20px; }
    .checklist li { margin: 8px 0; font-size: 14px; color: #374151; }
    .cta-button { display: inline-block; background: linear-gradient(135deg, #d97706 0%, #f59e0b 100%); color: white; padding: 14px 36px; border-radius: 8px; text-decoration: none; font-weight: bold; font-size: 15px; }
    .footer { text-align: center; margin-top: 28px; padding-top: 16px; border-top: 2px solid #e5e7eb; color: #6b7280; font-size: 13px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="reminder-badge">Reminder</div>
      <h1>Your Session is Tomorrow!</h1>
    </div>

    <p style="color: #555; font-size: 16px;">Hi ${data.recipientName}, just a friendly reminder about your upcoming session:</p>

    <div class="session-details">
      <h2>${data.serviceTitle}</h2>
      <div class="detail-row"><strong>Date:</strong> ${data.bookingDate}</div>
      <div class="detail-row"><strong>Time:</strong> ${data.slotLabel}</div>
      <div class="detail-row"><strong>Booking Code:</strong> ${data.bookingCode}</div>
    </div>

    <div class="checklist">
      <h3>Quick Checklist:</h3>
      <ul>
        <li>Resume and job description ready</li>
        <li>Questions prepared for the mentor</li>
        <li>Stable internet connection</li>
        <li>Quiet environment for the call</li>
      </ul>
    </div>

    <div style="text-align: center; margin: 24px 0;">
      ${data.meetLink ? `
      <a href="${data.meetLink}" style="display: inline-block; background: linear-gradient(135deg, #d97706 0%, #f59e0b 100%); color: white; padding: 16px 40px; border-radius: 10px; text-decoration: none; font-weight: bold; font-size: 16px; letter-spacing: 0.5px;">Join Meeting</a>
      <p style="margin: 12px 0 0 0; font-size: 12px; color: #6b7280; word-break: break-all;">${data.meetLink}</p>
      ` : `
      <a href="${siteUrl}/my-bookings" class="cta-button">View My Bookings</a>
      `}
    </div>

    <div class="footer">
      <p>Need help? Contact <a href="mailto:primoboostai@gmail.com" style="color: #d97706;">primoboostai@gmail.com</a></p>
      <p>Best regards,<br><strong>PrimoBoost AI Team</strong></p>
    </div>
  </div>
</body>
</html>`;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const caller = await getCaller(req);
    if (!caller.isService && !caller.user?.email) return denied("Sign in required.", 401, corsHeaders);

    const emailData: BookingEmailRequest = await req.json();

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);
    const siteUrl = Deno.env.get('SITE_URL') || 'https://primoboostai.in';

    // The booking decides who is mailed; the addresses and ids in the body are not trusted.
    let owned = supabase.from('session_bookings').select('user_id').eq('id', emailData.bookingId);
    if (!caller.isService) owned = owned.eq('user_id', caller.user!.id);
    const { data: booking } = await owned.maybeSingle();
    if (!booking) return denied("Booking not found.", 403, corsHeaders);
    const logUserId: string = booking.user_id;
    const { data: owner } = await supabase.auth.admin.getUserById(logUserId);
    if (!owner?.user?.email) return denied("Booking not found.", 403, corsHeaders);
    emailData.recipientEmail = owner.user.email;
    if (!caller.isService) {
      // A link or file named by the browser must not reach the mentor unless it is this booking's own.
      emailData.resumeFileUrl = undefined;
      if (emailData.resumeStoragePath && !emailData.resumeStoragePath.startsWith(`session-bookings/${logUserId}/${emailData.bookingId}/`)) {
        return denied("Resume not found.", 403, corsHeaders);
      }
    }

    const emailService = new EmailService();
    const shouldSendClientConfirmation = emailData.sendClientConfirmation !== false;
    const shouldSendMentorNotification = emailData.sendMentorNotification !== false;
    const shouldQueueReminder = emailData.queueReminder ?? shouldSendClientConfirmation;
    let resumeFileUrl = emailData.resumeFileUrl;
    let alreadyConfirmed = false;
    const results: { client: boolean; mentor: boolean; reminder: boolean } = {
      client: false,
      mentor: false,
      reminder: false,
    };
    const errors: string[] = [];

    if (shouldSendClientConfirmation) {
      const clientSubject = `Session Confirmed: ${emailData.serviceTitle} on ${emailData.bookingDate}`;
      const clientHtml = buildClientConfirmationHtml(emailData, siteUrl);

      const clientResult = await emailService.sendEmail({
        key: `booking:${emailData.bookingId}:client`,
        to: emailData.recipientEmail,
        subject: clientSubject,
        html: clientHtml,
      });

      alreadyConfirmed = !!clientResult.duplicate;
      if (!clientResult.duplicate) await logEmailSend(
        supabase,
        logUserId,
        'session_booking_confirmation',
        emailData.recipientEmail,
        clientSubject,
        clientResult.success ? 'sent' : 'failed',
        clientResult.error
      );
      results.client = clientResult.success;

      if (!clientResult.success) {
        errors.push(clientResult.error || 'Failed to send client confirmation email.');
      }
    }

    if (shouldSendMentorNotification) {
      if (!resumeFileUrl && emailData.resumeStoragePath) {
        const { data: signedResumeUrl, error: signedResumeUrlError } = await supabase.storage
          .from(SESSION_RESUME_BUCKET_ID)
          .createSignedUrl(emailData.resumeStoragePath, SESSION_RESUME_TTL_SECONDS, {
            download: emailData.resumeFileName || 'resume.pdf',
          });

        if (signedResumeUrlError) {
          errors.push(signedResumeUrlError.message || 'Failed to create secure resume link.');
        } else {
          resumeFileUrl = signedResumeUrl?.signedUrl;
        }
      }

      if (emailData.resumeStoragePath && !resumeFileUrl) {
        errors.push('Failed to attach the secure resume link for the mentor email.');
      }

      if (emailData.resumeStoragePath && !resumeFileUrl) {
        results.mentor = false;
      } else {
        const mentorEmail = Deno.env.get('SESSION_MENTOR_EMAIL') || Deno.env.get('HR_EMAIL') || 'primoboostai@gmail.com';
        // The same brief goes once; a changed brief is a new mail.
        const brief = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(
          JSON.stringify([emailData.preparationNotes ?? '', emailData.resumeFileName ?? '', emailData.resumeStoragePath ?? '']))));
        const briefId = [...brief.slice(0, 8)].map((b) => b.toString(16).padStart(2, '0')).join('');
        const mentorSubject = `Session Brief Received: ${emailData.serviceTitle} on ${emailData.bookingDate}`;
        const mentorHtml = buildMentorNotificationHtml({
          ...emailData,
          resumeFileUrl,
        });

        const mentorResult = await emailService.sendEmail({
          kind: 'internal',
          key: `booking:${emailData.bookingId}:mentor:${briefId}`,
          to: mentorEmail,
          subject: mentorSubject,
          html: mentorHtml,
        });

        if (!mentorResult.duplicate) await logEmailSend(
          supabase,
          logUserId,
          'session_booking_mentor_notification',
          mentorEmail,
          mentorSubject,
          mentorResult.success ? 'sent' : 'failed',
          mentorResult.error
        );
        results.mentor = mentorResult.success;

        if (!mentorResult.success) {
          errors.push(mentorResult.error || 'Failed to send mentor notification email.');
        }
      }
    }

    if (shouldQueueReminder && !alreadyConfirmed) {
      try {
        const reminderScheduleIso = getReminderScheduleIso(emailData.bookingDateIso, emailData.bookingDate);

        if (reminderScheduleIso) {
          const reminderDate = new Date(reminderScheduleIso);
          const now = new Date();

          if (reminderDate > now) {
            const reminderHtml = buildReminderHtml(emailData, siteUrl);
            const reminderSubject = `Reminder: Your session is tomorrow - ${emailData.serviceTitle}`;

            const { error: reminderInsertError } = await supabase.from('email_queue').insert({
              user_id: logUserId,
              email_type: 'session_reminder_24h',
              recipient_email: emailData.recipientEmail,
              email_data: {
                subject: reminderSubject,
                html_content: reminderHtml,
              },
              priority: 1,
              scheduled_for: reminderScheduleIso,
              status: 'pending',
              max_attempts: 3,
            });

            if (reminderInsertError) {
              console.error('Failed to queue reminder email:', reminderInsertError);
            } else {
              results.reminder = true;
            }
          }
        }
      } catch (reminderErr) {
        console.error('Failed to queue reminder email:', reminderErr);
      }
    }

    const success =
      (!shouldSendClientConfirmation || results.client) &&
      (!shouldSendMentorNotification || results.mentor);

    return new Response(
      JSON.stringify({
        success,
        results,
        message: success
          ? 'Session booking emails processed'
          : 'One or more requested session emails failed.',
        error: success ? null : errors[0] || 'Failed to process one or more requested session emails.',
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error: any) {
    console.error('Error sending session booking email:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message || 'Failed to send session booking email',
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
