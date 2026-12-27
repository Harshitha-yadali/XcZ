import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from 'jsr:@supabase/supabase-js@2';
import { denied, getCaller } from "../_shared/auth.ts";
import { canAutoApply, detectPlatform } from "../_shared/applyForm.ts";

/** Marks a Smart Apply row: the page shows its resume, the job link and "I've applied". */
const SMART_APPLY_MESSAGE = 'Smart Apply: your tailored resume is ready. Open the job, apply there with it, then press "I\'ve applied".';
import { findTwin } from "../_shared/jobCheck.ts";

// Puts an application on the queue and returns. A worker does the rest, so the
// user can close the site the moment they have pressed Auto Apply. Nothing here
// opens a browser: this function only has to be quick, and to be sure the job
// is one the user may apply to once.

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

/** A row still holding the one-live-application lock is the user's answer already. */
const LIVE = 'status.neq.failed';

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 200, headers: corsHeaders });

  try {
    const { user } = await getCaller(req);
    if (!user) return denied("Sign in required.", 401, corsHeaders);

    // `resumeVersionId` is the tailored resume. The browser still makes it, so
    // it comes in here; once the worker tailors the resume as well this becomes
    // optional and the worker fills it in.
    const { jobId, resumeVersionId, reservationId } = await req.json();
    if (typeof jobId !== 'string' || !jobId) return json({ success: false, error: 'Which job?' }, 400);

    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

    const { data: agent } = await supabase.from('apply_agents').select('active').eq('user_id', user.id).maybeSingle();
    if (!agent?.active) return json({ success: false, error: 'AGENT_OFF' }, 403);

    const { data: job } = await supabase
      .from('job_listings')
      .select('id, application_link, role_title, is_active, apply_check')
      .eq('id', jobId)
      .maybeSingle();
    if (!job) return json({ success: false, error: 'That job was not found.' }, 404);
    if (!job.application_link) return json({ success: false, error: 'This job has no application link.' }, 400);
    if (job.is_active === false) return json({ success: false, error: 'This job is no longer open.' }, 400);

    // One application per user and job. The database enforces it too; this is
    // here so a second press returns the first application rather than an error.
    const { data: live } = await supabase
      .from('auto_apply_applications')
      .select('id, status')
      .eq('user_id', user.id)
      .eq('job_listing_id', jobId)
      .or(LIVE)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (live) return json({ success: true, applicationId: live.id, status: live.status, queued: false });

    // The same job can sit on two listings, and the database only knows listings.
    const twin = await findTwin(supabase, user.id, job);
    if (twin) return json({ success: true, applicationId: twin.id, status: twin.status, queued: false });

    // A resume belongs to whoever asked for it; one named here is only used
    // when it is this user's own.
    let resumeId: string | null = null;
    if (typeof resumeVersionId === 'string' && resumeVersionId) {
      const { data: resume } = await supabase
        .from('optimized_resumes')
        .select('id')
        .eq('id', resumeVersionId)
        .eq('user_id', user.id)
        .maybeSingle();
      if (!resume) return json({ success: false, error: 'That tailored resume was not found.' }, 400);
      resumeId = resume.id;
    }

    // Only sites the runner finishes go on its queue; the rest are handed to the
    // user now rather than failing at a sign-in or captcha later. And only jobs
    // the runner has test-filled successfully ('works').
    // While the runner is down nothing would pick the application up, so the job
    // is Smart Apply until it is back.
    const { data: runnerUp } = await supabase.rpc('apply_worker_alive');
    const auto = canAutoApply(job.application_link) && job.apply_check === 'works' && runnerUp === true;

    // Auto Apply is paid with an Auto Apply credit, Smart Apply with a Quick
    // one. The browser picks which to reserve from the same rule; if the job
    // changed in between, nothing is queued and the browser gives the credit back.
    let reservation: { id: string; credit_type: string } | null = null;
    if (typeof reservationId === 'string' && reservationId) {
      const { data } = await supabase
        .from('credit_usage_reservations')
        .select('id, credit_type')
        .eq('id', reservationId)
        .eq('user_id', user.id)
        .in('status', ['reserved', 'finalized'])
        .maybeSingle();
      reservation = data;
    }
    if (auto && reservation?.credit_type !== 'auto_apply') {
      return json({ success: false, error: 'NO_AUTO_APPLY_CREDITS' }, 402);
    }
    if (!auto && reservation?.credit_type === 'auto_apply') {
      return json({ success: false, error: 'This job now needs you to submit it yourself (Smart Apply). Nothing was charged; press Apply again.' }, 409);
    }

    const { data: created, error } = await supabase
      .from('auto_apply_applications')
      .insert({
        user_id: user.id,
        job_listing_id: jobId,
        resume_version_id: resumeId,
        platform: detectPlatform(job.application_link),
        application_url: job.application_link,
        ...(auto
          ? { status: 'queued' }
          : { status: 'needs_manual_action', error_message: SMART_APPLY_MESSAGE }),
      })
      .select('id, status')
      .single();

    // Losing the race with another tab is not an error: that application is live.
    if (error?.code === '23505') {
      const { data: theirs } = await supabase
        .from('auto_apply_applications')
        .select('id, status')
        .eq('user_id', user.id).eq('job_listing_id', jobId).or(LIVE)
        .order('created_at', { ascending: false }).limit(1).maybeSingle();
      if (theirs) return json({ success: true, applicationId: theirs.id, status: theirs.status, queued: false });
    }
    if (error) throw error;

    // The Auto Apply credit that paid for this run, so the worker can give it
    // back if the employer's site fails it. Only runner-bound rows: a Smart
    // Apply row already delivered what was paid for. One credit pays for one
    // application (reservation_id is unique), so a reused one is refused.
    if (created.status === 'queued' && reservation) {
      const { error: linkError } = await supabase
        .from('auto_apply_credit_links')
        .insert({ application_id: created.id, reservation_id: reservation.id });
      if (linkError?.code === '23505') {
        await supabase.from('auto_apply_applications').delete().eq('id', created.id);
        return json({ success: false, error: 'NO_AUTO_APPLY_CREDITS' }, 402);
      }
      if (linkError) console.error('Could not link the credit to the application:', linkError);
    }

    return json({ success: true, applicationId: created.id, status: created.status, queued: true });
  } catch (error: any) {
    console.error('Error queueing auto-apply:', error);
    return json({ success: false, error: 'This application could not be queued. Please try again.' }, 500);
  }
});
