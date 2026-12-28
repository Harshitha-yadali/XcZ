// Logo for a company in the job email: the saved one, else the icon of the
// company's own website. A guessed website counts only when the page names the
// company in its title or site name, so a job on Keka never shows Keka's logo.
export interface LogoJob {
  company_name: string;
  application_link?: string | null;
  company_logo_url?: string | null;
  company_logo?: string | null;
}

type Fetch = (url: string, init?: RequestInit) => Promise<Response>;

const LEGAL = /\b(private|pvt|limited|ltd|llp|inc|corp|corporation)\b/g;
const plain = (s: string) =>
  s.toLowerCase().replace(/\(.*?\)/g, ' ').replace(/[^a-z0-9]+/g, ' ').replace(LEGAL, ' ').replace(/\s+/g, ' ').trim();
const compact = (s: string) => plain(s).replace(/ /g, '');

/** careers.dhl.com -> dhl.com; jobs.x.co.in -> x.co.in; '' for anything odd. */
const siteOf = (host: string) => {
  const p = host.toLowerCase().split('.');
  if (p.length < 2 || !/^[a-z]{2,}$/.test(p[p.length - 1])) return '';
  return p.slice(/^(co|ac|org|net|gov)$/.test(p[p.length - 2]) && p[p.length - 1].length === 2 ? -3 : -2).join('.');
};

/** Websites worth trying. `sure`: the job link itself is on the company's own domain. */
export function companySites(job: LogoJob): { site: string; sure: boolean }[] {
  const name = compact(job.company_name);
  const out: { site: string; sure: boolean }[] = [];
  const add = (site: string, sure = false) => {
    if (site && !out.some((s) => s.site === site)) out.push({ site, sure });
  };
  // Short names (CIS, QAD) belong to many companies, so those are never guessed.
  const guess = (word: string) => { if (word.length >= 5) add(`${word}.com`); };
  try {
    const host = new URL(job.application_link || '').hostname;
    const site = siteOf(host);
    add(site, !!name && site.split('.')[0] === name);
    const tenant = host.split('.')[0]; // testsigma.keka.com -> testsigma
    if (site && host !== site && !/^(www\d?|jobs?|careers?|apply|boards)$/.test(tenant)) guess(tenant);
  } catch { /* no usable link */ }
  guess(name);
  return out;
}

export const titleNames = (html: string, company: string) => {
  const metas = (html.match(/<meta\b[^>]*>/gi) ?? []).filter((m) => /["']og:(site_name|title)["']/i.test(m));
  const own = [html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '', ...metas.map((m) => m.match(/content=(["'])(.*?)\1/i)?.[2] ?? '')];
  const name = plain(company);
  return name.length > 1 && own.map((t) => plain(t.replace(/[()]/g, ' '))).some((t) =>
    ` ${t} `.includes(` ${name} `) || (name.length > 5 && t.replace(/ /g, '').includes(compact(company))));
};

export async function findCompanyLogo(job: LogoJob, get: Fetch = fetch): Promise<string | null> {
  const load = (url: string) =>
    get(url, { signal: AbortSignal.timeout(5000), headers: { 'User-Agent': 'Mozilla/5.0 (compatible; PrimoBoost)' } }).catch(() => null);

  for (const url of [job.company_logo_url, job.company_logo]) {
    if (!url || !/^https:\/\//i.test(url)) continue;
    const res = await load(url);
    await res?.body?.cancel();
    // Mail apps do not show SVG.
    if (res?.ok && /^image\/(png|jpe?g|gif|webp)/i.test(res.headers.get('content-type') ?? '')) return url;
  }

  for (const { site, sure } of companySites(job)) {
    if (!sure) {
      const page = await load(`https://${site}/`);
      if (!page?.ok || !titleNames((await page.text().catch(() => '')).slice(0, 200_000), job.company_name)) continue;
    }
    const icon = `https://www.google.com/s2/favicons?domain=${site}&sz=128`;
    const res = await load(icon);
    if (!res?.ok) continue;
    const b = new DataView(await res.arrayBuffer());
    // PNG width; anything under 32px looks blurred at 44px.
    if (b.byteLength > 24 && b.getUint32(0) === 0x89504e47 && b.getUint32(16) >= 32) return icon;
  }
  return null;
}
