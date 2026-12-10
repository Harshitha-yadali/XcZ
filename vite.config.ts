import { defineConfig, type Plugin, type Rollup } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

// Simple API middleware for development
function apiMiddleware() {
  return {
    name: 'api-middleware',
    configureServer(server: any) {
      server.middlewares.use(async (req: any, res: any, next: any) => {
        // Only handle /api/* routes
        if (!req.url.startsWith('/api/')) {
          return next();
        }

        // Parse body for POST requests
        if (req.method === 'POST') {
          let body = '';
          req.on('data', (chunk: any) => {
            body += chunk.toString();
          });
          req.on('end', async () => {
            try {
              req.body = JSON.parse(body);
            } catch (e) {
              req.body = {};
            }
            await handleApiRequest(req, res);
          });
        } else {
          await handleApiRequest(req, res);
        }
      });
    }
  };
}

async function handleApiRequest(req: any, res: any) {
  const url = req.url;

  // Route to appropriate handler
  if (url === '/api/ai-enrich' || url.startsWith('/api/ai-enrich?')) {
    const { handleAiEnrich } = await import('./src/api/ai-enrich');
    return handleAiEnrich(req, res);
  }

  if (url === '/api/ai-health' || url.startsWith('/api/ai-health?')) {
    const { handleAiHealth } = await import('./src/api/ai-health');
    return handleAiHealth(req, res);
  }

  // 404 for unknown routes
  res.statusCode = 404;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify({ error: 'Not Found' }));
}

// Writes dist/ads.txt only when VITE_ADSENSE_CLIENT (ca-pub-...) is set.
function adsTxt() {
  let client = '';
  return {
    name: 'ads-txt',
    configResolved(config: any) {
      client = String(config.env.VITE_ADSENSE_CLIENT || '').trim();
    },
    generateBundle(this: any) {
      if (!/^ca-pub-\d+$/.test(client)) return;
      const pub = client.replace(/^ca-/, '');
      this.emitFile({ type: 'asset', fileName: 'ads.txt', source: `google.com, ${pub}, DIRECT, f08c47fec0942fa0\n` });
    },
  };
}

// Without this the browser only learns which page file and which job it needs after
// all the app's JavaScript has run, so the main content shows up late.
// Adds a small inline script that starts those downloads along with the HTML.
function earlyPageLoad(): Plugin {
  let env: Record<string, string> = {};
  const pages: [pattern: string, file: string][] = [
    ['^/$', 'pages/HomePage.tsx'],
    ['^/jobs/?$', 'pages/JobsPage.tsx'],
    ['^/(jobs|careers)/[0-9a-f-]{36}/?$', 'pages/JobDetailsPageNew.tsx'],
    ['^/score-checker/?$', 'ResumeScoreChecker.tsx'],
    ['^/optimizer/?$', 'ResumeOptimizer.tsx'],
    ['^/guided-builder/?$', 'GuidedResumeBuilder.tsx'],
    ['^/pricing/?$', 'payment/SubscriptionPlans.tsx'],
    ['^/blog/?$', 'pages/EnhancedBlogPage.tsx'],
    ['^/blog/[^/]+/?$', 'pages/BlogPostPage.tsx'],
    ['^/gaming/?$', 'pages/GamingAptitudePage.tsx'],
  ];
  return {
    name: 'early-page-load',
    apply: 'build' as const,
    configResolved(config) {
      env = config.env;
    },
    transformIndexHtml: {
      order: 'post' as const,
      handler(_html, ctx) {
        const chunks = Object.values(ctx.bundle || {}).filter((c): c is Rollup.OutputChunk => c.type === 'chunk');
        const byName = new Map(chunks.map((c) => [c.fileName, c]));
        const withImports = (name: string, seen = new Set<string>()): Set<string> => {
          if (seen.has(name)) return seen;
          seen.add(name);
          byName.get(name)?.imports.forEach((i) => withImports(i, seen));
          return seen;
        };
        // Already in index.html: the entry and everything it imports.
        const entry = withImports(chunks.find((c) => c.isEntry)?.fileName ?? '');
        const routes = pages.map(([pattern, file]) => {
          const chunk = chunks.find((c) => c.moduleIds.some((id) => id.endsWith(`/components/${file}`)));
          return [pattern, chunk ? [...withImports(chunk.fileName)].filter((f) => !entry.has(f)) : []];
        });
        // Same public URL and anon key the app bundle carries; the app still fetches normally if either is missing.
        const api = [env.VITE_SUPABASE_PUBLIC_URL, env.VITE_SUPABASE_URL]
          .map((u) => (u || '').trim().replace(/\/+$/, ''))
          .find((u) => /^https:\/\//.test(u) && !/\.supabase\.co$/.test(u));
        const key = (env.VITE_SUPABASE_ANON_KEY || '').trim();
        const script = `(function(){var p=location.pathname,d=document;
${JSON.stringify(routes)}.forEach(function(r){if(new RegExp(r[0]).test(p))r[1].forEach(function(f){var l=d.createElement('link');l.rel='modulepreload';l.crossOrigin='';l.href='/'+f;d.head.appendChild(l)})});
var m=p.match(/^\\/(?:jobs|careers)\\/([0-9a-f-]{36})\\/?$/),u=${JSON.stringify(api || '')},k=${JSON.stringify(key)};
if(m&&u&&k)window.pbEarlyJob={id:m[1],job:fetch(u+'/rest/v1/job_listings?select=*&id=eq.'+m[1],{headers:{apikey:k,Authorization:'Bearer '+k}}).then(function(r){return r.ok?r.json():[]}).then(function(a){return a[0]||null}).catch(function(){return null})};
})();`;
        return [
          ...(api ? [{ tag: 'link', attrs: { rel: 'preconnect', href: api, crossorigin: '' }, injectTo: 'head-prepend' as const }] : []),
          { tag: 'script', children: script, injectTo: 'head' as const },
        ];
      },
    },
  };
}

export default defineConfig({
  plugins: [
    react(),
    apiMiddleware(),
    adsTxt(),
    earlyPageLoad(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    host: true,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          'vendor-motion': ['framer-motion'],
          'vendor-supabase': ['@supabase/supabase-js'],
          'vendor-forms': ['react-hook-form', '@hookform/resolvers', 'zod'],
        },
      },
    },
  },
});
