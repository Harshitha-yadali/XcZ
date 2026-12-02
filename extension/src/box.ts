// The small PrimoBoost box shown on a form page, and the application the site
// handed over. Shared by the Google Forms and the job-site fillers.
declare const chrome: any;

export interface Prepared {
  role: string;
  company: string;
  profile: any;
  saved: Record<string, string>;
  resumeUrl?: string;
  /** The job's address, so a filler acts only on the job the user opened. */
  url?: string;
}

const STYLE = `
  :host { all: initial; }
  div.box { position: fixed; right: 16px; bottom: 16px; z-index: 2147483647; width: 300px; box-sizing: border-box;
    padding: 14px 16px; border-radius: 12px; background: #fff; color: #1f2937; box-shadow: 0 8px 28px rgba(0,0,0,.25);
    font: 14px/1.45 system-ui, sans-serif; }
  h1 { margin: 0 0 6px; font-size: 14px; font-weight: 700; color: #0f766e; }
  p { margin: 0 0 8px; }
  ul { margin: 0 0 8px; padding-left: 18px; }
  button, a.button { display: inline-block; border: 0; border-radius: 8px; padding: 8px 12px; background: #0f766e; color: #fff;
    font: 600 14px system-ui, sans-serif; text-decoration: none; cursor: pointer; }
  button:disabled { opacity: .6; cursor: default; }
`;

/** The application the site prepared. The site may still be sending it as this page loads. */
export async function preparedApplication(): Promise<Prepared | null> {
  for (let attempt = 0; attempt < 4; attempt++) {
    const prepared = await chrome.runtime.sendMessage({ type: 'prepared' });
    if (prepared) return prepared;
    await new Promise((resolve) => setTimeout(resolve, 700));
  }
  return null;
}

let current: HTMLElement | null = null;

/** Shows the box, replacing one already on the page. */
export function show(build: (box: HTMLElement) => void) {
  current?.remove();
  const host = document.createElement('primoboost-helper');
  const root = host.attachShadow({ mode: 'open' });
  const style = document.createElement('style');
  style.textContent = STYLE;
  const box = document.createElement('div');
  box.className = 'box';
  const title = document.createElement('h1');
  title.textContent = 'PrimoBoost';
  box.append(title);
  build(box);
  root.append(style, box);
  document.documentElement.append(host);
  current = host;
}

// Words from the page go in as text, never as markup: a form's author wrote them.
export const line = (box: HTMLElement, text: string) => {
  const paragraph = document.createElement('p');
  paragraph.textContent = text;
  box.append(paragraph);
};

export const list = (box: HTMLElement, items: string[], max = 6) => {
  const ul = document.createElement('ul');
  for (const text of items.slice(0, max)) {
    const li = document.createElement('li');
    li.textContent = text;
    ul.append(li);
  }
  box.append(ul);
  if (items.length > max) line(box, `and ${items.length - max} more.`);
};

export const resumeLink = (box: HTMLElement, url?: string) => {
  if (!url) return;
  const download = document.createElement('a');
  download.className = 'button';
  download.href = url;
  download.target = '_blank';
  download.rel = 'noopener noreferrer';
  download.textContent = 'Download resume';
  box.append(download);
};
