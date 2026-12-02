// Runs on job-application pages (Greenhouse, Lever, Ashby, SmartRecruiters) in
// the user's own browser, after they opened the job from PrimoBoost. Uses the
// same engine as the Auto Apply robot to fill the form from their details and
// attach the tailored resume. It never ticks a captcha and never presses
// Submit: those are always the user's own clicks.
import { answerKey, clickField, fieldShape, fillForm, pickOpenOption, planFill, scanForm } from '../../supabase/functions/_shared/applyForm.ts';
import { line, list, preparedApplication, resumeLink, show, type Prepared } from './box.ts';

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const AMBER = '3px solid #f59e0b';

/** The robot check on the page, if any: reCAPTCHA, hCaptcha or Cloudflare Turnstile. */
const captcha = () => [...document.querySelectorAll('iframe')].find((frame) =>
  /recaptcha|hcaptcha|turnstile|challenges\.cloudflare/i.test(frame.src) && frame.getClientRects().length > 0) || null;

/** The tailored resume as the engine wants it, or null when it cannot be fetched. */
async function resumeFile(url?: string): Promise<{ name: string; base64: string } | null> {
  if (!url) return null;
  try {
    const response = await fetch(url);
    if (!response.ok) return null;
    const bytes = new Uint8Array(await response.arrayBuffer());
    let binary = '';
    for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return { name: 'Resume.pdf', base64: btoa(binary) };
  } catch {
    return null;
  }
}

async function fill(prepared: Prepared) {
  const fields = scanForm();
  const { fills, missing } = planFill(fields, prepared.profile, prepared.saved || {});
  const resume = await resumeFile(prepared.resumeUrl);
  const { resumeAttached } = fillForm({ fills, resume });

  // Custom dropdowns take a click and a pick; one that does not open is left to the user.
  const leftIds = new Set<number>();
  for (const item of fills.filter((f) => f.type === 'combobox')) {
    clickField(item.id);
    await wait(400);
    if (!pickOpenOption({ id: item.id, value: item.value })) {
      leftIds.add(item.id);
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    }
    await wait(150);
  }
  const missingKeys = new Set(missing.map((question) => question.key));
  for (const field of fields) if (missingKeys.has(answerKey(field.label))) leftIds.add(field.id);
  const left = fields.filter((field: any) => leftIds.has(field.id));
  for (const field of left) {
    document.querySelectorAll<HTMLElement>(`[data-pb-field="${field.id}"]`).forEach((el) => { el.style.outline = AMBER; });
  }
  const filled = fills.filter((f) => !leftIds.has(f.id)).length;

  const check = captcha();
  if (check) {
    check.style.outline = AMBER;
    check.scrollIntoView({ block: 'center', behavior: 'smooth' });
  } else if (left[0]) {
    document.querySelector<HTMLElement>(`[data-pb-field="${left[0].id}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }

  show((box) => {
    line(box, `Filled ${filled} answer${filled === 1 ? '' : 's'}.`);
    if (left.length) {
      line(box, 'Left for you (outlined in amber):');
      list(box, left.map((field: any) => field.label || 'Unnamed field'));
    }
    if (resume && resumeAttached) line(box, 'Your tailored resume is attached.');
    else {
      line(box, 'Attach your tailored resume yourself:');
      resumeLink(box, prepared.resumeUrl);
    }
    line(box, check
      ? 'Tick "I\'m not a robot" (outlined), check your answers, then press Submit yourself.'
      : 'Check every answer, then press Submit yourself.');
  });
}

async function start() {
  // Only for an application the user opened from PrimoBoost in this browser session.
  const prepared = await preparedApplication();
  if (!prepared) return;
  // Not the site of the job they opened (another tab, another job board): stay out of the way.
  // A form inside a frame (Greenhouse embedded on a company site) sits on another host, so frames pass.
  let jobHost = '';
  try { jobHost = new URL(prepared.url || '').hostname; } catch { /* older site build: no address */ }
  if (jobHost && window === window.top && jobHost !== location.hostname) return;
  // These sites draw the form with scripts and move between steps without
  // loading a new page (Oracle, Workday). Watch for a new set of fields and
  // offer to fill each one. fieldShape is the engine's cheap check, made for polling.
  let offered = '';
  for (const until = Date.now() + 30 * 60 * 1000; Date.now() < until; await wait(1500)) {
    const { count, shape } = fieldShape();
    if (count < 2 || shape === offered) continue;
    await wait(800); // let the step finish drawing
    offered = fieldShape().shape;
    offer(prepared);
  }
}

function offer(prepared: Prepared) {
  show((box) => {
    line(box, `Fill this application for ${prepared.role} at ${prepared.company}?`);
    const button = document.createElement('button');
    button.textContent = 'Fill with PrimoBoost';
    button.addEventListener('click', () => {
      button.disabled = true;
      button.textContent = 'Filling...';
      fill(prepared).catch(() => show((b) => line(b, 'Could not fill this form. Please fill it yourself; your resume is ready on PrimoBoost.')));
    });
    box.append(button);
  });
}

start();
