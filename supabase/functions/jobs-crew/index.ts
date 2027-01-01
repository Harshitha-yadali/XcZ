// Jobs crew (pg_cron jobs-crew, daily 06:30 IST, before the morning job emails): Claude
// searches the web for fresh openings in India (fresher, internship, experienced) on
// company career sites; each new one goes through extract-job-from-url, the extractor the
// admin form uses, and is listed. Closed and duplicate jobs are skipped; the owner gets a
// summary. POST {"preview": true} finds and reads the jobs without listing or emailing.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { EmailService } from '../_shared/emailService.ts';
import { getCaller } from '../_shared/auth.ts';
import { reportHtml } from '../_shared/growthCrew.ts';
import { pageSaysClosed, postingKey } from '../_shared/jobCheck.ts';
import { type Category, type Extracted, type Find, JOBS_SYSTEM, parseFinds, pickNew, QUOTA, roleKey, toListing } from '../_shared/jobsCrew.ts';

const OWNER = 'primoboostai@gmail.com';
const DEADLINE_MS = 330_000; // stop starting new pages after this; the platform stops us at 400 s
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

/** Claude with web search; resumes on pause_turn. */
async function search(prompt: string): Promise<string> {
  const messages: unknown[] = [{ role: 'user', content: prompt }];
  for (let i = 0; i < 4; i++) {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': Deno.env.get('ANTHROPIC_API_KEY') || '', 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({
        model: 'claude-sonnet-5-5',
        max_tokens: 16000,
        output_config: { effort: 'medium' },
        system: JOBS_SYSTEM,
        tools: [{ type: 'web_search_20260318', name: 'web_search', max_uses: 20, user_location: { type: 'approximate', country: 'IN' } }],
        messages,
      }),
    });
    const body = await res.json();
    if (!res.ok) throw new Error(`Claude ${res.status}: ${body?.error?.message ?? 'request failed'}`);
    if (body.stop_reason === 'refusal') throw new Error('Claude declined');
    if (body.stop_reason === 'pause_turn') { messages.push({ role: 'assistant', content: body.content }); continue; }
    return (body.content as { type: string; text?: string }[]).filter((b) => b.type === 'text').map((b) => b.text).join('').trim();
  }
  throw new Error('Search did not finish after 4 rounds');
}

async function extract(url: string): Promise<Extracted> {
  const res = await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/extract-job-from-url`, {
    method: 'POST',
    // The extractor keeps the gateway's JWT check (the admin form calls it), so send the
    // service key, a JWT; the cron secret is not one and is refused with 401.
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`,
      apikey: Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '',
    },
    body: JSON.stringify({ jobUrl: url, aiMode: 'bulk' }),
    signal: AbortSignal.timeout(120_000),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body?.success || !body.job) throw new Error(body?.error || `extractor ${res.status}`);
  return body.job as Extracted;
}

Deno.serve(async (req) => {
  if (!(await getCaller(req)).isAdmin) return json({ error: 'Not allowed.' }, 401);
  const preview = Boolean((await req.json().catch(() => ({})))?.preview);
  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const started = Date.now();
  const now = new Date();

  try {
    // Everything listed in the last 90 days, so nothing is listed twice.
    const { data: recent, error } = await supabase.from('job_listings')
      .select('company_name, role_title, application_link, created_at')
      .gte('created_at', new Date(started - 90 * 86400_000).toISOString())
      .order('created_at', { ascending: false });
    if (error) throw new Error(`job_listings: ${error.message}`);
    const known = new Set<string>();
    for (const j of recent ?? []) {
      known.add(postingKey(j.application_link, j.role_title));
      known.add(roleKey(j.company_name, j.role_title));
    }
    known.delete('');

    const wanted = Object.entries(QUOTA).map(([c, n]) => `${n * 2} ${c}`).join(', ');
    const already = (recent ?? []).slice(0, 150).map((j) => `${j.company_name} - ${j.role_title}`).join('\n');
    const finds = parseFinds(await search(`Today is ${now.toISOString().slice(0, 10)}. Find ${wanted} openings.\n\nAlready listed (skip these):\n${already}`));
    const picked = pickNew(finds, known);

    const added: { find: Find; id?: string }[] = [];
    const skipped: string[] = [];
    const filled: Record<Category, number> = { Fresher: 0, Internship: 0, Experienced: 0 };
    let next = 0;
    // ponytail: 4 pages at a time keeps the free extractor models and the 400 s limit happy.
    const worker = async () => {
      while (next < picked.length && Date.now() - started < DEADLINE_MS) {
        const find = picked[next++];
        if (filled[find.category] >= QUOTA[find.category]) continue;
        const label = `${find.company} - ${find.role}`;
        try {
          const readFrom = find.readUrl ?? find.url;
          if (await pageSaysClosed(readFrom)) { skipped.push(`${label}: closed`); continue; }
          const made = toListing(await extract(readFrom), find, now);
          if ('skip' in made) { skipped.push(`${label}: ${made.skip}`); continue; }
          const keys = [postingKey(String(made.row.application_link), String(made.row.role_title)), roleKey(String(made.row.company_name), String(made.row.role_title))];
          if (keys.some((k) => k && known.has(k))) { skipped.push(`${label}: already listed`); continue; }
          if (filled[find.category] >= QUOTA[find.category]) continue;
          filled[find.category]++;
          keys.forEach((k) => known.add(k));
          if (preview) { added.push({ find }); continue; }
          const { data, error: insertError } = await supabase.from('job_listings').insert(made.row).select('id').single();
          if (insertError) { filled[find.category]--; skipped.push(`${label}: save failed (${insertError.message})`); continue; }
          added.push({ find, id: data.id });
        } catch (e) {
          skipped.push(`${label}: ${String(e).slice(0, 120)}`);
        }
      }
    };
    await Promise.all([worker(), worker(), worker(), worker()]);

    const short = (Object.keys(QUOTA) as Category[]).filter((c) => filled[c] < QUOTA[c]).map((c) => `${c} ${filled[c]}/${QUOTA[c]}`);
    const report = [
      `${preview ? 'Would add' : 'Added'} ${added.length} jobs (Claude found ${finds.length}, ${picked.length} new to us).`,
      short.length ? `Short of today's target: ${short.join(', ')}.` : 'Every category hit its target.',
      '',
      ...added.map(({ find, id }) => `- [${find.category}] ${find.company} - ${find.role}${id ? `: https://primoboostai.in/jobs/${id}` : ''}`),
      ...(skipped.length ? ['', 'Skipped:', ...skipped.map((s) => `- ${s}`)] : []),
    ].join('\n');
    const title = `Jobs crew: ${added.length} new jobs (${now.toISOString().slice(0, 10)})`;
    if (preview) return json({ success: true, preview, title, report, finds });

    await supabase.from('growth_reports').insert({ mode: 'jobs', numbers: { added: added.length, found: finds.length, new: picked.length, filled }, report });
    const sent = await new EmailService().sendEmail({
      kind: 'internal', to: OWNER, subject: title,
      html: reportHtml(title, report).replace('Growth crew, PrimoBoost AI. Advice only: nothing was sent, posted or changed.', 'Jobs crew, PrimoBoost AI. The jobs above are live on the site; the daily job emails pick them up.'),
    });
    console.log('jobs_crew', { added: added.length, found: finds.length, skipped: skipped.length, emailed: sent.success });
    return json({ success: true, added: added.length, skipped: skipped.length, emailed: sent.success });
  } catch (e) {
    console.error('jobs_crew_failed', String(e));
    return json({ error: String(e) }, 500);
  }
});
