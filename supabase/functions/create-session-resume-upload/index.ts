// Recovered from the live deployment, where it was written; it was missing from the repo.
/* eslint-disable @typescript-eslint/no-explicit-any */
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from 'npm:@supabase/supabase-js@2';
import {
  SESSION_RESUME_BUCKET_ID,
  SESSION_RESUME_MAX_BYTES,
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

interface CreateSessionResumeUploadRequest {
  bookingId: string;
  fileName: string;
  contentType?: string;
  fileSize?: number;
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

    const body: CreateSessionResumeUploadRequest = await req.json();
    if (!body.bookingId) {
      throw new Error('bookingId is required.');
    }

    if (body.contentType && body.contentType !== 'application/pdf') {
      throw new Error('Only PDF files are allowed.');
    }

    if (Number(body.fileSize || 0) > SESSION_RESUME_MAX_BYTES) {
      throw new Error('Resume PDF must be 5 MB or smaller.');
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
      throw new Error('Resume upload is only allowed for confirmed bookings.');
    }

    await ensureSessionResumeBucket(supabase);

    const storagePath = buildSessionResumeStoragePath(user.id, body.bookingId);
    const displayFileName = sanitizeSessionResumeFileName(body.fileName);
    const { data: signedUpload, error: signedUploadError } = await supabase.storage
      .from(SESSION_RESUME_BUCKET_ID)
      .createSignedUploadUrl(storagePath, { upsert: true });

    if (signedUploadError || !signedUpload?.token) {
      throw new Error(signedUploadError?.message || 'Failed to prepare resume upload.');
    }

    return new Response(
      JSON.stringify({
        success: true,
        bucketId: SESSION_RESUME_BUCKET_ID,
        storagePath,
        token: signedUpload.token,
        fileName: displayFileName,
        expiresAt: getSessionResumeExpiryIso(),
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
        error: error.message || 'Failed to prepare session resume upload.',
      }),
      {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      },
    );
  }
});
