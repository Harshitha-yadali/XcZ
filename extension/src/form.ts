// Runs on Google Forms, in the user's own browser, where they are already signed
// in. It offers to fill the form from their PrimoBoost details and reports what is
// left. Nothing here presses Next or Submit: that is always the user's click.
import { isPrefilled, needsEmailTick, prefillLink, questionsOf, readLoadData, reportOn } from '../../supabase/functions/_shared/googleForm.ts';
import { line, list, preparedApplication, resumeLink, show } from './box.ts';

async function start() {
  if (!location.pathname.endsWith('/viewform')) return;
  const scripts = [...document.scripts].map((script) => script.textContent || '');
  const data = readLoadData(scripts);
  const questions = questionsOf(data);
  if (!questions.length) return;
  const prepared = await preparedApplication();
  if (!prepared) return;

  // Google wipes the address of a signed-in form as it loads. This is the one it opened with.
  const opened = performance.getEntriesByType('navigation')[0]?.name ?? location.href;
  if (!isPrefilled(opened)) {
    show((box) => {
      line(box, `Fill this form for ${prepared.role} at ${prepared.company}?`);
      const fill = document.createElement('button');
      fill.textContent = 'Fill the form';
      fill.addEventListener('click', () => {
        location.assign(prefillLink(location.href, questions, prepared.profile, prepared.saved));
      });
      box.append(fill);
    });
    return;
  }

  const { filled, left, uploads } = reportOn(opened, questions);
  show((box) => {
    line(box, `Filled ${filled} answer${filled === 1 ? '' : 's'}.`);
    if (left.length) {
      line(box, 'Left for you:');
      list(box, left);
    }
    if (uploads.length) {
      line(box, `Attach your resume to: ${uploads.join(', ')}.`);
      resumeLink(box, prepared.resumeUrl);
    }
    if (needsEmailTick(data)) line(box, 'Tick the box beside your email at the top of the form.');
    line(box, 'Check every answer, then press Submit yourself.');
  });
}

start();
