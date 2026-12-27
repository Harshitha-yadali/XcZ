// Cloudflare Pages rules, built from the routes in src/App.tsx so a new route can never be
// forgotten. dist/404.html answers unknown addresses with a real 404 status, which also
// turns off Pages' "serve index.html for everything" fallback — so every app route without
// its own prerendered file needs a rule that serves the empty app shell (dist/app.html).
//
// A rule wins over a real file, so a section with prerendered children (/blog, /tutorials...)
// must not get a `/section/*` rule. An address there with no file gets 404.html, which is
// the same app shell: a blog post published after the last build still opens for visitors.

/**
 * @param {string} appSource text of src/App.tsx
 * @param {Iterable<string>} prerendered routes that have their own HTML file
 * @returns {string} contents of dist/_redirects
 */
export function buildRedirects(appSource, prerendered) {
  const files = new Set(prerendered);
  const paths = [...new Set([...appSource.matchAll(/\bpath="(\/[^"]*)"/g)].map((m) => m[1]))];

  const prefixes = [...new Set(paths.filter((p) => p.includes('/:')).map((p) => p.slice(0, p.indexOf('/:') + 1)))]
    .filter((prefix) => ![...files].some((f) => f.startsWith(prefix)));
  const wild = prefixes.filter((p) => !prefixes.some((other) => other !== p && p.startsWith(other)));

  const exact = paths.filter((p) => p !== '/' && !p.includes(':') && !files.has(p) && !wild.some((w) => p.startsWith(w)));

  return [...exact.map((p) => `${p} /app 200`), ...wild.map((p) => `${p}* /app 200`)].join('\n') + '\n';
}
