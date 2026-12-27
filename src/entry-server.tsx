import { renderToStaticMarkup } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server';
import { Routes, Route } from 'react-router-dom';
import { HelmetProvider, type HelmetServerState } from 'react-helmet-async';
import { RoleHubPage } from './components/pages/seo/RoleHubPage';
import { RoleResumePage } from './components/pages/seo/RoleResumePage';
import { CompanyHubPage } from './components/pages/seo/CompanyHubPage';
import { CompanyResumePage } from './components/pages/seo/CompanyResumePage';
import { ComparisonHubPage } from './components/pages/seo/ComparisonHubPage';
import { ComparisonPage } from './components/pages/seo/ComparisonPage';
import { SeoLandingPage } from './components/pages/seo/SeoLandingPage';
import { SEO_LANDING_PAGES } from './data/seo/landingPages';
import { Tutorials, TutorialPage } from './components/pages/Tutorials';
import { BlogPostPage } from './components/pages/BlogPostPage';
import { HomePage } from './components/pages/HomePage';
import { FaqPage } from './components/pages/FaqPage';
import { AboutUs } from './components/pages/AboutUs';
import { Contact } from './components/pages/Contact';
import { PrivacyPolicyPage } from './components/pages/PrivacyPolicyPage';
import { TermsAndConditionsPage } from './components/pages/TermsAndConditionsPage';

/** Static-content pages rendered in full so crawlers (AdSense review) see the real text. */
export const CONTENT_PAGES = ['/about', '/contact', '/faq', '/privacy-policy', '/terms-and-conditions'];
import { Seo } from './seo/Seo';
import { FEED_POSTS, livePosts, postTitle } from './data/careerFeed';
import { APP_PAGES, type AppPageSeo } from './seo/appPages';
import type { BlogPostWithRelations } from './types/blog';
import type { JobListing } from './types/jobs';

export interface RenderExtras {
  /** The post for a /blog/:slug route. */
  blogPost?: BlogPostWithRelations;
  /** Every published post, listed on the /blog page. */
  blogPosts?: { slug: string; title: string; excerpt?: string | null }[];
  /** Newest open jobs at build time, listed on the /jobs page. */
  jobs?: OpenJob[];
}

export type OpenJob = Pick<
  JobListing,
  'id' | 'role_title' | 'company_name' | 'location_type' | 'location_city' | 'experience_required' | 'qualification' | 'short_description' | 'posted_date'
>;

const formatDay = (date: string) =>
  new Date(date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' });

/** Some imported jobs carry HTML or a whole job description in short_description. */
const summary = (text: string | null | undefined) => {
  const plain = (text ?? '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  return plain.length > 300 ? `${plain.slice(0, 300).replace(/\s\S*$/, '')}…` : plain;
};

const noop = () => {};

/** Static stand-in for an app page: right head tags, one H1, a summary and links. */
function StaticAppPage({ path, page, blogPosts, jobs }: { path: string; page: AppPageSeo } & Pick<RenderExtras, 'blogPosts' | 'jobs'>) {
  return (
    <>
      <Seo title={page.title} description={page.description} canonicalPath={path} />
      <main style={{ maxWidth: 960, margin: '0 auto', padding: '48px 24px' }}>
        <h1>{page.h1}</h1>
        <p>{page.intro}</p>
        {page.sections?.map((s) => (
          <section key={s.heading}>
            <h2>{s.heading}</h2>
            {s.text && <p>{s.text}</p>}
            {s.items && <ul>{s.items.map((item) => <li key={item}>{item}</li>)}</ul>}
          </section>
        ))}
        {path === '/blog' && blogPosts?.length ? (
          <ul>
            {blogPosts.map((p) => (
              <li key={p.slug}>
                <a href={`/blog/${p.slug}`}>{p.title}</a>
                {p.excerpt ? ` — ${p.excerpt}` : ''}
              </li>
            ))}
          </ul>
        ) : null}
        {path === '/jobs' && jobs?.length ? (
          <section>
            <h2>Newest openings</h2>
            <p>Open when this page was last updated, {formatDay(new Date().toISOString())}. Check the job page before you apply.</p>
            {jobs.map((job) => (
              <article key={job.id}>
                <h3><a href={`/jobs/${job.id}`}>{job.role_title} at {job.company_name}</a></h3>
                <p>{[job.location_type, job.location_city, `Posted ${formatDay(job.posted_date)}`].filter(Boolean).join(' · ')}</p>
                <p>{summary(job.short_description)}</p>
                {job.experience_required && <p>Experience: {summary(job.experience_required)}</p>}
                {job.qualification && <p>Who can apply: {summary(job.qualification)}</p>}
              </article>
            ))}
          </section>
        ) : null}
        {path === '/career-feed'
          ? livePosts(FEED_POSTS).map((p) => (
              <article key={p.id}>
                <h2>{postTitle(p)}</h2>
                {p.slides.slice(1).map((s) => <p key={s}>{s.split('**').join('')}</p>)}
                <p>{p.caption}</p>
              </article>
            ))
          : null}
        <nav aria-label="PrimoBoost AI tools">
          {page.links.filter((l) => l.path !== path).map((l) => (
            <a key={l.path} href={l.path} style={{ marginRight: 16 }}>{l.label}</a>
          ))}
        </nav>
      </main>
    </>
  );
}

/**
 * Server-only render entry used exclusively by scripts/prerender.mjs (via Vite's
 * ssrLoadModule, at build time — never shipped to the browser). Deliberately renders
 * ONLY the static-data-driven SEO page tree, not the full <App/> shell, since App's
 * Header/Nav/Auth/payment state depends on Supabase, browser storage and other
 * client-only context that isn't safe (or meaningful) to execute during a Node build.
 * Real visitors always get the full interactive SPA — this only produces the initial
 * static HTML crawlers and social-share unfurlers see before/without JS executing.
 */
export interface ServerRenderResult {
  html: string;
  helmet: HelmetServerState;
}

export function render(url: string, extras: RenderExtras = {}): ServerRenderResult {
  const helmetContext: { helmet?: HelmetServerState } = {};

  const html = renderToStaticMarkup(
    <StaticRouter location={url}>
      <HelmetProvider context={helmetContext}>
        <Routes>
          <Route path="/resume-for" element={<RoleHubPage />} />
          <Route path="/resume-for/:roleSlug" element={<RoleResumePage />} />
          <Route path="/resume-for-company" element={<CompanyHubPage />} />
          <Route path="/resume-for-company/:companySlug" element={<CompanyResumePage />} />
          <Route path="/compare" element={<ComparisonHubPage />} />
          <Route path="/compare/:comparisonSlug" element={<ComparisonPage />} />
          <Route path="/tutorials" element={<Tutorials showAds={false} />} />
          <Route path="/tutorials/:slug" element={<TutorialPage showAds={false} />} />
          {SEO_LANDING_PAGES.map((page) => (
            <Route key={page.slug} path={page.path} element={<SeoLandingPage slug={page.slug} />} />
          ))}
          {Object.entries(APP_PAGES).map(([path, page]) => (
            <Route key={path} path={path} element={<StaticAppPage path={path} page={page} blogPosts={extras.blogPosts} jobs={extras.jobs} />} />
          ))}
          <Route path="/" element={<HomePage isAuthenticated={false} onShowAuth={noop} onShowSubscriptionPlans={noop} onShowSubscriptionPlansDirectly={noop} userSubscription={null} />} />
          <Route path="/faq" element={<FaqPage />} />
          <Route path="/about" element={<AboutUs />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
          <Route path="/terms-and-conditions" element={<TermsAndConditionsPage />} />
          <Route path="/blog/:slug"element={<BlogPostPage initialPost={extras.blogPost} showAds={false} />} />
        </Routes>
      </HelmetProvider>
    </StaticRouter>
  );

  if (!helmetContext.helmet) {
    throw new Error(`[entry-server] Helmet context was not populated while rendering "${url}"`);
  }

  return { html, helmet: helmetContext.helmet };
}
