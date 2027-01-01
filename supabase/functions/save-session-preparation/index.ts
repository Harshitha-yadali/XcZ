// Recovered from the live deployment, where it was written; it was missing from the repo.
/* eslint-disable @typescript-eslint/no-explicit-any */
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from 'npm:@supabase/supabase-js@2';
import {
  SESSION_RESUME_BUCKET_ID,
  SESSION_RESUME_TTL_SECONDS,
  buildSessionResumeStoragePath,
  ensureSessionResumeBucket,
  getSessionResumeExpiryIso,
  sanitizeSessionResumeFileName,
} from '../_shared/sessionResumeStorage.ts';

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface SaveSessionPreparationRequest {
  bookingId: string;
  preparationNotes: string;
  resumeFileName: string;
  resumeStoragePath: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization') || req.headers.get('authorization');
    if (!authHeader) {
      throw new Error('Missing authorization header.');
    }

    const body: SaveSessionPreparationRequest = await req.json();
    if (!body.bookingId || !body.resumeStoragePath) {
      throw new Error('bookingId and resumeStoragePath are required.');
    }

    if (!body.preparationNotes?.trim() || body.preparationNotes.trim().length < 20) {
      throw new Error('Please write 2-3 lines about why you are joining this session.');
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const token = authHeader.replace('Bearer ', '');
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser(token);

    if (userError || !user) {
      throw new Error('Invalid user token.');
    }

    const expectedPath = buildSessionResumeStoragePath(user.id, body.bookingId);
    if (body.resumeStoragePath !== expectedPath) {
      throw new Error('Unexpected resume storage path.');
    }

    const { data: booking, error: bookingError } = await supabase
      .from('session_bookings')
      .select('id, user_id, status')
      .eq('id', body.bookingId)
      .maybeSingle();

    if (bookingError || !booking) {
      throw new Error('Session booking not found.');
    }

    if (booking.user_id !== user.id) {
      throw new Error('You do not have access to this booking.');
    }

    if (booking.status !== 'confirmed') {
      throw new Error('Session preparation is only allowed for confirmed bookings.');
    }

    await ensureSessionResumeBucket(supabase);

    const { error: infoError } = await supabase.storage
      .from(SESSION_RESUME_BUCKET_ID)
      .info(body.resumeStoragePath);

    if (infoError) {
      throw new Error(infoError.message || 'Uploaded resume PDF could not be found.');
    }

    const safeFileName = sanitizeSessionResumeFileName(body.resumeFileName);
    const expiresAt = getSessionResumeExpiryIso();
    const { data: signedUrlData, error: signedUrlError } = await supabase.storage
      .from(SESSION_RESUME_BUCKET_ID)
      .createSignedUrl(body.resumeStoragePath, SESSION_RESUME_TTL_SECONDS, {
        download: safeFileName,
      });

    if (signedUrlError || !signedUrlData?.signedUrl) {
      throw new Error(signedUrlError?.message || 'Failed to create secure resume link.');
    }

    const nowIso = new Date().toISOString();
    const { error: bookingUpdateError } = await supabase
      .from('session_bookings')
      .update({
        preparation_notes: body.preparationNotes.trim(),
        resume_file_name: safeFileName,
        resume_storage_path: body.resumeStoragePath,
        resume_public_url: signedUrlData.signedUrl,
        resume_upload_expires_at: expiresAt,
        resume_deleted_at: null,
        preparation_submitted_at: nowIso,
        updated_at: nowIso,
      })
      .eq('id', body.bookingId);

    if (bookingUpdateError) {
      throw new Error(bookingUpdateError.message || 'Failed to save session preparation.');
    }

    const { error: cleanupQueueError } = await supabase
      .from('session_resume_cleanup_queue')
      .upsert({
        booking_id: body.bookingId,
        bucket_id: SESSION_RESUME_BUCKET_ID,
        storage_path: body.resumeStoragePath,
        delete_after: expiresAt,
        deleted_at: null,
        attempts: 0,
        last_error: null,
        updated_at: nowIso,
      }, {
        onConflict: 'booking_id',
      });

    if (cleanupQueueError) {
      throw new Error(cleanupQueueError.message || 'Failed to schedule resume cleanup.');
    }

    return new Response(
      JSON.stringify({
        success: true,
        resumeFileUrl: signedUrlData.signedUrl,
        expiresAt,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      },
    );
  } catch (error: any) {
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message || 'Failed to save session preparation.',
      }),
      {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      },
    );
  }
});
