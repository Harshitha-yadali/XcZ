// Captures a job page from the live site as one tall phone-width screenshot,
// plus where its sections sit, for the page-walkthrough Reel.
//
//   node capture.mjs <url> <output.png>
//
// Drives Chrome over the DevTools protocol directly (Node 22's built-in
// WebSocket), so there is nothing to install. Set CHROME to the browser binary
// if it is not in one of the usual places.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// A 9:16 phone viewport at 2x gives a 1080px-wide image, the Reel's width.
export const VIEWPORT = { width: 540, height: 960, scale: 2 };
// Tesseract's largest canvas side is 7680px; stay under it at 2x.
const MAX_PAGE_HEIGHT = 3600;

const CHROME_PATHS = [
  process.env.CHROME,
  '/usr/bin/google-chrome',
  '/usr/bin/chromium-browser',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter(Boolean);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Runs in the page. Finds each section by its visible text and returns its
// box in CSS pixels; a section it cannot find is simply left out.
function locateSections({ role, city }) {
  const escape = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // The innermost element whose whole text matches: labels often sit beside an icon.
  const find = (pattern) => [...document.querySelectorAll('h1, h2, h3, span, p, div')]
    .filter((element) => pattern.test(element.textContent.trim().replace(/\s+/g, ' ')) && element.getBoundingClientRect().width > 0)
    .sort((one, other) => one.querySelectorAll('*').length - other.querySelectorAll('*').length)[0];
  const box = (element) => {
    if (!element) return null;
    const rect = element.getBoundingClientRect();
    return rect.width && rect.height ? { x: rect.x + scrollX, y: rect.y + scrollY, width: rect.width, height: rect.height } : null;
  };
  // The nearest rounded card around an element that is at least `minWidth` wide.
  const card = (element, minWidth) => {
    for (let node = element; node && node !== document.body; node = node.parentElement) {
      if (/rounded/.test(node.className?.baseVal ?? node.className ?? '') && node.getBoundingClientRect().width >= minWidth) return box(node);
    }
    return null;
  };
  const heading = role ? find(new RegExp(`^${escape(role)}$`, 'i')) : null;
  const sections = {
    title: card(heading, 400),
    location: city ? box(find(new RegExp(`^${escape(city)}$`, 'i'))?.parentElement) : null,
    package: card(find(/^package$/i), 150),
    audience: card(find(/^who it'?s for$/i), 150),
    experience: card(find(/^experience$/i), 150),
    description: card(find(/^job description$/i), 400),
  };
  return { sections, pageHeight: document.documentElement.scrollHeight, ready: Boolean(heading || document.querySelectorAll('h1').length > 1) };
}

/**
 * Returns { file, width, height, sections } with pixel sizes of the saved PNG
 * and section boxes in those same pixels. Throws if the page never renders.
 */
export async function capturePage(url, file, { role, city } = {}) {
  const chrome = CHROME_PATHS.find((candidate) => existsSync(candidate));
  if (!chrome) throw new Error('Chrome not found; set the CHROME environment variable.');

  const profile = mkdtempSync(path.join(tmpdir(), 'reel-chrome-'));
  const browser = spawn(chrome, [
    '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--hide-scrollbars',
    '--disable-gpu', '--no-sandbox', 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] });

  try {
    // Chrome prints the DevTools address on stderr once it is listening.
    const endpoint = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Chrome did not start within 30 seconds.')), 30000);
      let output = '';
      browser.stderr.on('data', (chunk) => {
        output += chunk;
        const match = output.match(/DevTools listening on (ws:\/\/\S+)/);
        if (match) { clearTimeout(timer); resolve(match[1]); }
      });
      browser.on('exit', () => { clearTimeout(timer); reject(new Error('Chrome exited before it was ready.')); });
    });

    const port = new URL(endpoint).port;
    const target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
    const socket = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = () => reject(new Error('Could not connect to Chrome.')); });

    let nextId = 1;
    const pending = new Map();
    socket.onmessage = (event) => {
      const message = JSON.parse(event.data);
      const waiter = pending.get(message.id);
      if (!waiter) return;
      pending.delete(message.id);
      if (message.error) waiter.reject(new Error(message.error.message));
      else waiter.resolve(message.result);
    };
    const send = (method, params = {}) => new Promise((resolve, reject) => {
      const id = nextId++;
      pending.set(id, { resolve, reject });
      socket.send(JSON.stringify({ id, method, params }));
    });
    const evaluate = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true })).result.value;

    await send('Emulation.setDeviceMetricsOverride', { width: VIEWPORT.width, height: VIEWPORT.height, deviceScaleFactor: VIEWPORT.scale, mobile: true });
    await send('Page.navigate', { url });

    // The site is a single-page app: wait for the job heading, then let images and fonts settle.
    const located = `(${locateSections.toString()})(${JSON.stringify({ role: role ?? null, city: city ?? null })})`;
    let page = null;
    for (let attempt = 0; attempt < 60 && !page?.ready; attempt++) {
      await sleep(500);
      page = await evaluate(located).catch(() => null);
    }
    if (!page?.ready) throw new Error(`Job page did not render: ${url}`);
    // Sections arrive as the job data loads; wait until the page stops growing.
    for (let stable = 0, attempt = 0; stable < 4 && attempt < 40; attempt++) {
      await sleep(500);
      const next = await evaluate(located);
      stable = next.pageHeight === page.pageHeight ? stable + 1 : 0;
      page = next;
    }

    const height = Math.min(page.pageHeight, MAX_PAGE_HEIGHT);
    const shot = await send('Page.captureScreenshot', {
      format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: VIEWPORT.width, height, scale: 1 },
    });
    writeFileSync(file, Buffer.from(shot.data, 'base64'));
    socket.close();

    const toPixels = (rect) => rect && Object.fromEntries(Object.entries(rect).map(([key, value]) => [key, Math.round(value * VIEWPORT.scale)]));
    const sections = Object.fromEntries(Object.entries(page.sections).map(([name, rect]) => [name, toPixels(rect)]).filter(([, rect]) => rect && rect.y < height * VIEWPORT.scale));
    return { file, width: VIEWPORT.width * VIEWPORT.scale, height: height * VIEWPORT.scale, sections };
  } finally {
    browser.kill();
    await sleep(300);
    rmSync(profile, { recursive: true, force: true, maxRetries: 3 });
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [url, file, role, city] = process.argv.slice(2);
  if (!url || !file) {
    console.error('Usage: node capture.mjs <url> <output.png> [role] [city]');
    process.exit(1);
  }
  console.log(JSON.stringify(await capturePage(url, file, { role, city }), null, 2));
}
