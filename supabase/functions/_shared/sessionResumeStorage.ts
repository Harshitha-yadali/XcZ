// Recovered from the live deployment, where it was written; it was missing from the repo.
/* eslint-disable @typescript-eslint/no-explicit-any */
export const SESSION_RESUME_BUCKET_ID = 'session-resumes';
export const SESSION_RESUME_MAX_BYTES = 5 * 1024 * 1024;
export const SESSION_RESUME_TTL_SECONDS = 24 * 60 * 60;

export function sanitizeSessionResumeFileName(fileName?: string): string {
  const trimmed = (fileName || 'resume.pdf').trim() || 'resume.pdf';
  const sanitized = trimmed.replace(/[^a-zA-Z0-9._-]/g, '_');

  if (sanitized.toLowerCase().endsWith('.pdf')) {
    return sanitized;
  }

  return `${sanitized}.pdf`;
}

export function buildSessionResumeStoragePath(userId: string, bookingId: string): string {
  return `session-bookings/${userId}/${bookingId}/resume.pdf`;
}

export function getSessionResumeExpiryIso(now = new Date()): string {
  return new Date(now.getTime() + SESSION_RESUME_TTL_SECONDS * 1000).toISOString();
}

function isAlreadyExistsError(error: any): boolean {
  const message = String(error?.message || '').toLowerCase();
  return message.includes('already exists') || message.includes('duplicate');
}

function isNotFoundError(error: any): boolean {
  const message = String(error?.message || '').toLowerCase();
  return message.includes('not found') || message.includes('no rows') || message.includes('404');
}

export async function ensureSessionResumeBucket(supabase: any): Promise<void> {
  const { error } = await supabase.storage.createBucket(SESSION_RESUME_BUCKET_ID, {
    public: false,
    fileSizeLimit: SESSION_RESUME_MAX_BYTES,
    allowedMimeTypes: ['application/pdf'],
  });

  if (error && !isAlreadyExistsError(error)) {
    throw new Error(error.message || 'Failed to ensure session resume bucket.');
  }
}

export async function cleanupExpiredSessionResumes(
  supabase: any,
  limit = 25,
): Promise<{ processed: number; deleted: number; failed: number }> {
  const nowIso = new Date().toISOString();
  const { data: dueResumes, error } = await supabase
    .from('session_resume_cleanup_queue')
    .select('id, booking_id, bucket_id, storage_path, attempts')
    .is('deleted_at', null)
    .lte('delete_after', nowIso)
    .order('delete_after', { ascending: true })
    .limit(limit);

  if (error) {
    throw new Error(error.message || 'Failed to fetch expired session resumes.');
  }

  let deleted = 0;
  let failed = 0;

  for (const resume of dueResumes || []) {
    const attemptCount = Number(resume.attempts || 0) + 1;
    const bucketId = resume.bucket_id || SESSION_RESUME_BUCKET_ID;
    const deleteTimestamp = new Date().toISOString();

    const { error: removeError } = await supabase.storage
      .from(bucketId)
      .remove([resume.storage_path]);

    if (removeError && !isNotFoundError(removeError)) {
      failed += 1;
      await supabase
        .from('session_resume_cleanup_queue')
        .update({
          attempts: attemptCount,
          last_error: removeError.message || 'Failed to delete session resume.',
          updated_at: deleteTimestamp,
        })
        .eq('id', resume.id);
      continue;
    }

    deleted += 1;

    await supabase
      .from('session_resume_cleanup_queue')
      .update({
        deleted_at: deleteTimestamp,
        attempts: attemptCount,
        last_error: null,
        updated_at: deleteTimestamp,
      })
      .eq('id', resume.id);

    const { error: bookingUpdateError } = await supabase
      .from('session_bookings')
      .update({
        resume_storage_path: null,
        resume_public_url: null,
        resume_deleted_at: deleteTimestamp,
        updated_at: deleteTimestamp,
      })
      .eq('id', resume.booking_id);

    if (bookingUpdateError) {
      console.error('Failed to update session booking after resume cleanup:', bookingUpdateError);
    }
  }

  return {
    processed: (dueResumes || []).length,
    deleted,
    failed,
  };
}
