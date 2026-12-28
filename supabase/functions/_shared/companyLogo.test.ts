import { describe, expect, it } from 'vitest';
import { companySites, findCompanyLogo, titleNames } from './companyLogo';

const png = (width: number) => {
  const b = new DataView(new ArrayBuffer(32));
  b.setUint32(0, 0x89504e47);
  b.setUint32(16, width);
  return new Response(b.buffer, { headers: { 'content-type': 'image/png' } });
};
const web = (pages: Record<string, () => Response>) => async (url: string) => pages[url]?.() ?? new Response('', { status: 404 });
const page = (title: string) => () => new Response(`<html><title>${title}</title></html>`);
const icon = (site: string) => `https://www.google.com/s2/favicons?domain=${site}&sz=128`;

describe('company logo for the job email', () => {
  it('uses the saved logo only when it loads and is not an SVG', async () => {
    const url = 'https://x.in/logo';
    const job = { company_name: 'X', company_logo_url: url };
    expect(await findCompanyLogo(job, web({ [url]: () => png(10) }))).toBe(url);
    expect(await findCompanyLogo(job, web({ [url]: () => new Response('', { headers: { 'content-type': 'image/svg+xml' } }) }))).toBeNull();
    expect(await findCompanyLogo(job, web({}))).toBeNull();
  });

  it("never shows the hiring system's logo", async () => {
    const job = { company_name: 'Testsigma', application_link: 'https://testsigma.keka.com/careers/1' };
    const keka = { 'https://keka.com/': page('Keka HR'), [icon('keka.com')]: () => png(96) };
    expect(await findCompanyLogo(job, web(keka))).toBeNull();
    expect(await findCompanyLogo(job, web({ ...keka, 'https://testsigma.com/': page('Testsigma | AI testing'), [icon('testsigma.com')]: () => png(128) })))
      .toBe(icon('testsigma.com'));
  });

  it('never guesses a website from a short name', async () => {
    const cis = { company_name: 'CIS (Cyber Infrastructure)', application_link: 'https://career.cisin.com/job/1' };
    expect(companySites(cis).map((s) => s.site)).toEqual(['cisin.com']);
    expect(await findCompanyLogo(cis, web({ 'https://cisin.com/': page('Cyber Infrastructure (CIS) | AI'), [icon('cisin.com')]: () => png(48) })))
      .toBe(icon('cisin.com'));
  });

  it("trusts the company's own domain, and skips tiny icons and other companies", async () => {
    const dhl = { company_name: 'DHL', application_link: 'https://careers.dhl.com/job/1' };
    expect(companySites(dhl)[0]).toEqual({ site: 'dhl.com', sure: true });
    expect(await findCompanyLogo(dhl, web({ [icon('dhl.com')]: () => png(16) }))).toBeNull();
    expect(await findCompanyLogo(dhl, web({ [icon('dhl.com')]: () => png(64) }))).toBe(icon('dhl.com'));
    expect(titleNames('<title>#1 Test Platform</title><meta property="og:site_name" content="Testsigma"/>', 'Testsigma')).toBe(true);
    expect(titleNames('<title>Glorybound Church</title>', 'Glory')).toBe(false);
    expect(titleNames('<title>Embarking On Voyage Digital</title>', 'EmbarkingOnVoyage')).toBe(true);
  });
});
