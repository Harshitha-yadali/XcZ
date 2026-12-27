// Runs after `vite build`. Loads src/entry-server.tsx through Vite's own SSR module
// loader (same mechanism the official Vite SSR guide uses for a dev server, reused
// here as a one-off Node script — no extra ts-node/tsx dependency, no second bundle),
// renders every programmatic/content SEO route to static markup, and writes each one
// as dist/<route>/index.html with page-specific <title>/meta/OG/canonical/JSON-LD
// spliced in. Static hosts serve `<route>/index.html` for `/<route>` automatically
// before the app-shell rules in dist/_redirects (see app-redirects.mjs), so real users still get
// the full interactive app — crawlers and social-share unfurlers now see real per-page
// content and tags instead of the one generic index.html shell for these routes.
import { createServer } from 'vite';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildRedirects } from './app-redirects.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');

async function collectRoutes(server) {
  const [{ RESUME_ROLES }, { RESUME_COMPANIES }, { RESUME_COMPARISONS }, { SEO_LANDING_PAGES }] = await Promise.all([
    server.ssrLoadModule('/src/data/seo/roles.ts'),
    server.ssrLoadModule('/src/data/seo/companies.ts'),
    server.ssrLoadModule('/src/data/seo/comparisons.ts'),
    server.ssrLoadModule('/src/data/seo/landingPages.ts'),
  ]);
  const { TUTORIALS } = await server.ssrLoadModule('/src/data/tutorials.ts');
  const { APP_PAGES } = await server.ssrLoadModule('/src/seo/appPages.ts');
  const { CONTENT_PAGES } = await server.ssrLoadModule('/src/entry-server.tsx');

  return [
    ...Object.keys(APP_PAGES),
    ...CONTENT_PAGES,
    '/resume-for',
    ...RESUME_ROLES.map((r) => `/resume-for/${r.slug}`),
    '/resume-for-company',
    ...RESUME_COMPANIES.map((c) => `/resume-for-company/${c.slug}`),
    '/compare',
    ...RESUME_COMPARISONS.map((c) => `/compare/${c.slug}`),
    ...SEO_LANDING_PAGES.map((p) => p.path),
    '/tutorials',
    ...TUTORIALS.map((t) => `/tutorials/${t.slug}`),
  ];
}

/** Strips the generic per-site tags baked into the built index.html template so
 * per-route Helmet output can replace them without duplicating title/meta/canonical. */
function stripDefaultHeadTags(html) {
  return html
    .replace(/<title>[\s\S]*?<\/title>\s*/, '')
    .replace(/<meta name="description"[^>]*>\s*/, '')
    .replace(/<meta name="keywords"[^>]*>\s*/, '')
    .replace(/<meta name="robots"[^>]*>\s*/, '')
    .replace(/<link rel="canonical"[^>]*>\s*/, '')
    .replace(/<meta property="og:[^>]*>\s*/g, '')
    .replace(/<meta name="twitter:[^>]*>\s*/g, '')
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>\s*/, '');
}

/** Published posts with categories/tags, read with the public anon key. Empty when the
 * build has no Supabase env (local builds): blog pages then stay client-rendered. */
async function loadBlogPosts(server) {
  if (!process.env.VITE_SUPABASE_URL || !process.env.VITE_SUPABASE_ANON_KEY) {
    console.warn('[prerender] VITE_SUPABASE_URL/VITE_SUPABASE_ANON_KEY not set — skipping blog posts.');
    return [];
  }
  try {
    const { blogService } = await server.ssrLoadModule('/src/services/blogService.ts');
    const { posts } = await blogService.fetchPublishedPosts(1, 1000);
    return posts;
  } catch (err) {
    console.warn('[prerender] Could not load blog posts, skipping them:', err.message || err);
    return [];
  }
}

/** Newest open jobs for the /jobs page. Empty without Supabase env, like the blog posts. */
async function loadOpenJobs(server) {
  if (!process.env.VITE_SUPABASE_URL || !process.env.VITE_SUPABASE_ANON_KEY) return [];
  try {
    const { supabase } = await server.ssrLoadModule('/src/lib/supabase.ts');
    const { data, error } = await supabase
      .from('job_listings')
      .select('id, role_title, company_name, location_type, location_city, experience_required, qualification, short_description, posted_date')
      .eq('is_active', true)
      .or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`)
      .order('posted_date', { ascending: false })
      .limit(40);
    if (error) throw error;
    return data;
  } catch (err) {
    console.warn('[prerender] Could not load jobs, skipping them:', err.message || err);
    return [];
  }
}

function helmetToHtml(helmet) {
  return ['title', 'meta', 'link', 'script'].map((key) => helmet[key].toString()).join('\n    ');
}

async function main() {
  const template = await readFile(path.join(DIST, 'index.html'), 'utf-8');
  const bareTemplate = stripDefaultHeadTags(template);

  const server = await createServer({
    root: ROOT,
    server: { middlewareMode: true },
    appType: 'custom',
    logLevel: 'error',
  });

  try {
    const routes = await collectRoutes(server);
    const [posts, jobs] = await Promise.all([loadBlogPosts(server), loadOpenJobs(server)]);
    const { render } = await server.ssrLoadModule('/src/entry-server.tsx');
    const blogPosts = posts.map((p) => ({ slug: p.slug, title: p.title, excerpt: p.excerpt }));

    const pages = [
      ...routes.map((route) => ({ route, extras: { blogPosts, jobs } })),
      ...posts.map((post) => ({ route: `/blog/${post.slug}`, extras: { blogPost: post } })),
    ];

    // The home page keeps the head tags already in index.html; only its body is filled in.
    const home = template
      .replace('</head>', '  <link rel="canonical" href="https://primoboostai.in/" data-rh="true" />\n  </head>')
      .replace('<div id="root"></div>', () => `<div id="root">${render('/').html}</div>`);
    await writeFile(path.join(DIST, 'index.html'), home, 'utf-8');

    // The empty app shell: for app routes without their own file, and (with a 404 status) for unknown ones.
    await writeFile(path.join(DIST, 'app.html'), template, 'utf-8');
    await writeFile(path.join(DIST, '404.html'), template, 'utf-8');
    const appSource = await readFile(path.join(ROOT, 'src/App.tsx'), 'utf-8');
    await writeFile(path.join(DIST, '_redirects'), buildRedirects(appSource, ['/', ...pages.map((p) => p.route)]), 'utf-8');

    let written = 0;
    for (const { route, extras } of pages) {
      const { html: appHtml, helmet } = render(route, extras);
      const pageHtml = bareTemplate
        .replace('</head>', () => `${helmetToHtml(helmet)}\n  </head>`)
        .replace('<div id="root"></div>', () => `<div id="root">${appHtml}</div>`);

      // <route>.html, not <route>/index.html: Cloudflare Pages serves /route straight from
      // route.html, while a folder index answers /route with a 308 to /route/ — and the
      // sitemap and canonicals use the no-slash address.
      const outPath = path.join(DIST, `${route.replace(/^\//, '')}.html`);
      await mkdir(path.dirname(outPath), { recursive: true });
      await writeFile(outPath, pageHtml, 'utf-8');
      written++;
    }

    console.log(`[prerender] Wrote ${written} static pages under dist/ (${posts.length} blog posts, ${jobs.length} jobs on /jobs).`);
  } finally {
    await server.close();
  }
}

main().catch((err) => {
  console.error('[prerender] Failed:', err);
  process.exit(1);
});
