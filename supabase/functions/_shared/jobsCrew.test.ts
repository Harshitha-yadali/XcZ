import { describe, expect, it } from 'vitest';
import { isCompanyLink, parseFinds, pickNew, QUOTA, roleKey, toListing, type Find } from './jobsCrew';
import { postingKey } from './jobCheck';

const now = new Date('2026-12-06T01:00:00Z');
const find = (url: string, category: Find['category'] = 'Fresher', company = 'Acme', role = 'Associate SE'): Find => ({ url, category, company, role });

describe('parseFinds', () => {
  it('reads the last json block and drops bad rows', () => {
    const text = 'Notes\n```json\n[{"url":"x"}]\n```\nFinal:\n```json\n[{"url":"https://acme.com/careers/1","category":"fresher","company":"Acme","role":"SE"},{"url":"","category":"Fresher"},{"url":"https://b.com/j/2","category":"Senior"}]\n```';
    expect(parseFinds(text)).toEqual([{ url: 'https://acme.com/careers/1', category: 'Fresher', company: 'Acme', role: 'SE' }]);
  });
  it('returns nothing for an answer without json', () => {
    expect(parseFinds('No openings today.')).toEqual([]);
  });
});

describe('pickNew', () => {
  it('keeps company links we do not list, once each, at most twice the quota', () => {
    const known = new Set([postingKey('https://old.com/jobs/9', 'Analyst'), roleKey('Old Co', 'Analyst')]);
    const finds = [
      find('https://www.linkedin.com/jobs/view/1'),                         // job board
      find('https://old.com/jobs/9', 'Fresher', 'Old', 'Analyst'),          // same link and role
      find('https://other.com/x', 'Fresher', 'Old Co', 'Analyst'),          // same company and role
      find('https://jobs.lever.co/acme/1'),
      find('https://jobs.lever.co/acme/1?utm_source=x'),                    // same posting
      ...Array.from({ length: 10 }, (_, i) => find(`https://in.com/i/${i}`, 'Internship', 'In', `Intern ${i}`)),
    ];
    const picked = pickNew(finds, known);
    expect(picked.map((f) => f.url)[0]).toBe('https://jobs.lever.co/acme/1');
    expect(picked.filter((f) => f.category === 'Fresher')).toHaveLength(1);
    expect(picked.filter((f) => f.category === 'Internship')).toHaveLength(QUOTA.Internship * 2);
  });
});

describe('toListing', () => {
  const page = {
    company_name: 'Acme', role_title: 'Associate Software Engineer', domain: 'Software Engineering',
    location_type: 'Hybrid', city: 'Pune', experience_required: '0-1 years', qualification: 'B.Tech',
    required_skills: 'Java, SQL', short_description: 'Build things.', full_job_description: 'x'.repeat(250),
    application_link: 'https://acme.com/careers/1', source_platform: 'workday',
  };
  it('makes a full row tagged with the crew and the category', () => {
    const made = toListing(page, find('https://acme.com/careers/1'), now);
    expect('row' in made && made.row).toMatchObject({
      company_name: 'Acme', location_type: 'Hybrid', job_category: 'Fresher', skills: ['Java', 'SQL'],
      source_api: 'jobs_crew', is_active: true, posted_date: now.toISOString(), expires_at: null,
    });
  });
  it('skips thin, expired and job-board pages', () => {
    expect(toListing({ ...page, full_job_description: 'short', short_description: '' }, find('https://acme.com/1'), now)).toEqual({ skip: 'page had too little job description' });
    expect(toListing({ ...page, expires_at: '2026-12-01' }, find('https://acme.com/1'), now)).toEqual({ skip: 'already past its last date' });
    expect(toListing({ ...page, application_link: 'https://www.naukri.com/job/1' }, find('https://acme.com/1'), now)).toEqual({ skip: 'apply link goes to a job board' });
  });
  it('fills safe defaults the page left out', () => {
    const made = toListing({ ...page, domain: '', experience_required: '', qualification: '', location_type: '', city: '' }, find('https://acme.com/1', 'Experienced'), now);
    expect('row' in made && made.row).toMatchObject({ domain: 'Other', experience_required: '1+ years', qualification: 'Any graduate', location_type: 'Onsite', location_city: null });
  });
});

describe('isCompanyLink', () => {
  it('accepts careers sites and hiring systems, refuses boards and junk', () => {
    expect(isCompanyLink('https://careers.ibm.com/job/123')).toBe(true);
    expect(isCompanyLink('https://boards.greenhouse.io/acme/jobs/1')).toBe(true);
    expect(isCompanyLink('https://internshala.com/internship/detail/1')).toBe(false);
    expect(isCompanyLink('not a url')).toBe(false);
  });
});
