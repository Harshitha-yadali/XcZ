// /tutorials (index) and /tutorials/:slug (one written guide). Content: src/data/tutorials.ts.
import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowRight, BookOpen, CheckCircle2, Clock, Lightbulb, PlayCircle } from 'lucide-react';
import { Seo } from '../../seo/Seo';
import { faqPageSchema, howToSchema, webPageSchema } from '../../seo/schema';
import { Breadcrumbs } from '../seo/Breadcrumbs';
import { AdSlot } from '../ads/AdSlot';
import { TUTORIALS, getTutorialBySlug } from '../../data/tutorials';

// Our own YouTube walkthroughs.
const VIDEOS = [
  { id: 'x6AD2JsGafA', title: 'Getting started with PrimoBoost AI' },
  { id: '_Jez3fo4NJs', title: 'JD-based resume optimization' },
];

// Prerender has no auth context, so it renders without ad slots.
interface Props {
  showAds?: boolean;
}

const shell = 'min-h-screen bg-surface-deep text-slate-100 px-4 sm:px-6 py-10 md:pl-20';
const primaryCta = 'inline-flex min-h-11 items-center gap-2 rounded-lg bg-gradient-to-r from-brand-500 to-cyan-500 px-5 font-semibold text-surface-deep hover:opacity-90';

export function Tutorials({ showAds = true }: Props) {
  const description = 'Free step-by-step guides: check your resume ATS score, tailor your resume to a job, build a resume, Auto Apply to jobs, optimize LinkedIn and practise interviews.';
  return (
    <>
      <Seo
        title="Tutorials: Step-by-Step Guides"
        description={description}
        canonicalPath="/tutorials"
        jsonLd={[webPageSchema({ path: '/tutorials', name: 'PrimoBoost AI Tutorials', description })]}
      />
      <main className={shell}>
        <div className="mx-auto max-w-5xl space-y-10">
          <Breadcrumbs items={[{ name: 'Tutorials', path: '/tutorials' }]} />

          <header className="space-y-3">
            <h1 className="text-3xl font-bold sm:text-4xl">Tutorials</h1>
            <p className="max-w-3xl text-lg leading-relaxed text-ink-muted">
              Short step-by-step guides for every PrimoBoost AI tool, from your first resume score check to your first interview.
            </p>
          </header>

          <section aria-labelledby="guides-heading">
            <h2 id="guides-heading" className="sr-only">Guides</h2>
            <ul className="grid gap-4 sm:grid-cols-2">
              {TUTORIALS.map((t) => (
                <li key={t.slug}>
                  <Link
                    to={`/tutorials/${t.slug}`}
                    className="group flex h-full flex-col rounded-xl border border-surface bg-surface-sunken/60 p-5 transition-colors hover:border-brand-500/50"
                  >
                    <div className="mb-2 flex items-center gap-3 text-xs text-ink-muted">
                      <span className="rounded-full bg-brand-500/10 px-2.5 py-1 font-medium text-brand-500">{t.category}</span>
                      <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" aria-hidden="true" />{t.minutes} min</span>
                      <span>{t.steps.length} steps</span>
                    </div>
                    <h3 className="text-lg font-semibold text-slate-100">{t.title}</h3>
                    <p className="mt-1 flex-1 text-sm text-ink-muted">{t.summary}</p>
                    <span className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-brand-500">
                      Read guide <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          {showAds && <AdSlot />}

          <section aria-labelledby="videos-heading" className="space-y-4">
            <h2 id="videos-heading" className="text-xl font-semibold">Video walkthroughs</h2>
            <ul className="grid gap-4 sm:grid-cols-2">
              {VIDEOS.map((v) => (
                <li key={v.id}>
                  <a
                    href={`https://www.youtube.com/watch?v=${v.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group block overflow-hidden rounded-xl border border-surface bg-surface-sunken/60 hover:border-brand-500/50"
                  >
                    <div className="relative aspect-video">
                      <img src={`https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`} alt="" loading="lazy" className="h-full w-full object-cover" />
                      <PlayCircle className="absolute inset-0 m-auto h-14 w-14 text-white/90 drop-shadow-lg" aria-hidden="true" />
                    </div>
                    <p className="p-4 font-medium">{v.title} <span className="text-sm text-ink-muted">(YouTube)</span></p>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </main>
    </>
  );
}

export function TutorialPage({ showAds = true }: Props) {
  const { slug } = useParams<{ slug: string }>();
  const t = slug ? getTutorialBySlug(slug) : undefined;
  if (!t) return <Navigate to="/tutorials" replace />;

  const path = `/tutorials/${t.slug}`;
  const others = TUTORIALS.filter((o) => o.slug !== t.slug).slice(0, 3);
  const jsonLd = [
    webPageSchema({ path, name: t.title, description: t.summary, breadcrumb: [{ name: 'Tutorials', path: '/tutorials' }, { name: t.title, path }] }),
    howToSchema({ name: t.title, description: t.summary, totalTime: `PT${t.minutes}M`, steps: t.steps.map((s) => ({ name: s.title, text: s.text })) }),
    faqPageSchema(t.faqs),
  ];

  return (
    <>
      <Seo title={t.title} description={t.summary} canonicalPath={path} jsonLd={jsonLd} />
      <main className={shell}>
        <article className="mx-auto max-w-3xl space-y-10">
          <Breadcrumbs items={[{ name: 'Tutorials', path: '/tutorials' }, { name: t.title, path }]} />

          <header className="space-y-4">
            <div className="flex flex-wrap items-center gap-3 text-sm text-ink-muted">
              <span className="rounded-full bg-brand-500/10 px-3 py-1 text-xs font-medium uppercase tracking-wide text-brand-500">{t.category}</span>
              <span className="flex items-center gap-1"><Clock className="h-4 w-4" aria-hidden="true" />{t.minutes} min</span>
            </div>
            <h1 className="text-3xl font-bold sm:text-4xl">{t.title}</h1>
            <p className="text-lg leading-relaxed text-ink-muted">{t.summary}</p>
            <p className="text-sm text-ink-muted"><strong className="text-slate-200">For:</strong> {t.forWho}</p>
            <Link to={t.cta.path} className={primaryCta}>{t.cta.label} <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
          </header>

          <section aria-labelledby="steps-heading" className="space-y-4">
            <h2 id="steps-heading" className="text-xl font-semibold">Step by step</h2>
            <ol className="space-y-4">
              {t.steps.map((s, i) => (
                <li key={s.title} className="flex gap-4 rounded-xl border border-surface bg-surface-sunken/60 p-4">
                  <span className="grid h-8 w-8 flex-none place-items-center rounded-full bg-brand-500/15 font-semibold text-brand-500">{i + 1}</span>
                  <div>
                    <h3 className="font-semibold text-slate-100">{s.title}</h3>
                    <p className="mt-1 leading-relaxed text-ink-muted">{s.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          {showAds && <AdSlot />}

          <section aria-labelledby="tips-heading" className="space-y-3">
            <h2 id="tips-heading" className="flex items-center gap-2 text-xl font-semibold"><Lightbulb className="h-5 w-5 text-brand-500" aria-hidden="true" />Tips</h2>
            <ul className="space-y-2">
              {t.tips.map((tip) => (
                <li key={tip} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-brand-500" aria-hidden="true" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="faq-heading" className="space-y-3">
            <h2 id="faq-heading" className="text-xl font-semibold">Questions</h2>
            {t.faqs.map((f) => (
              <details key={f.question} className="rounded-lg border border-surface bg-surface-sunken/60 p-4">
                <summary className="cursor-pointer font-medium text-slate-100">{f.question}</summary>
                <p className="mt-2 text-ink-muted">{f.answer}</p>
              </details>
            ))}
          </section>

          <div className="rounded-xl border border-brand-500/30 bg-brand-500/[0.06] p-5">
            <p className="font-semibold">Ready to try it?</p>
            <Link to={t.cta.path} className={`${primaryCta} mt-3`}>{t.cta.label} <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
          </div>

          <nav aria-labelledby="more-heading" className="space-y-3">
            <h2 id="more-heading" className="flex items-center gap-2 text-xl font-semibold"><BookOpen className="h-5 w-5 text-brand-500" aria-hidden="true" />More guides</h2>
            <ul className="space-y-2">
              {others.map((o) => (
                <li key={o.slug}><Link to={`/tutorials/${o.slug}`} className="text-brand-500 hover:underline">{o.title}</Link></li>
              ))}
              <li><Link to="/tutorials" className="text-ink-muted hover:underline">All tutorials</Link></li>
            </ul>
          </nav>
        </article>
      </main>
    </>
  );
}
