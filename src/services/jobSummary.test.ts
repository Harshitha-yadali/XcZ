import { describe, it, expect } from 'vitest';
import { buildJobSummary } from './jobSummary';
import type { JobListing } from '../types/jobs';

const base = (over: Partial<JobListing>): JobListing => ({
  id: 'j1',
  company_name: 'Acme Labs',
  role_title: 'Software Engineer',
  domain: 'IT',
  location_type: 'Hybrid',
  experience_required: '',
  qualification: '',
  short_description: '',
  description: '',
  full_description: '',
  application_link: 'https://example.com/apply',
  posted_date: '2026-11-01',
  source_api: 'manual',
  is_active: true,
  created_at: '2026-11-01',
  updated_at: '2026-11-01',
  ...over,
});

const allText = (s: ReturnType<typeof buildJobSummary>) =>
  JSON.stringify([s.facts, s.skills, s.apply, s.tips, s.metaDescription]);

describe('buildJobSummary', () => {
  it('fresher job: batches, package, description skills, fresher tips', () => {
    const s = buildJobSummary(base({
      role_title: 'Graduate Engineer Trainee',
      job_category: 'Fresher',
      experience_required: '0-1 years',
      qualification: 'B.E/B.Tech (CSE, IT)',
      eligible_years: '2025, 2026',
      location_city: 'Bengaluru',
      package_amount: 450000,
      package_type: 'CTC',
      has_aptitude_test: true,
      full_description: '<p>You will build services in Java and Python with SQL databases and Git.</p>',
    }));
    expect(s.isFresher).toBe(true);
    expect(s.facts).toContainEqual({ label: 'Eligible batches', value: '2025, 2026' });
    expect(s.facts).toContainEqual({ label: 'Package', value: '₹4.5 LPA (CTC)' });
    expect(s.facts).toContainEqual({ label: 'Location', value: 'Bengaluru · Hybrid' });
    expect(s.skillsFromDescription).toBe(true);
    expect(s.skills).toEqual(expect.arrayContaining(['Java', 'Python']));
    expect(s.tips.length).toBeGreaterThanOrEqual(2);
    expect(s.tips.join(' ')).toMatch(/2025 \/ 2026 batch/);
    expect(s.tips.join(' ')).toMatch(/test round/);
    expect(s.apply.kind).toBe('manual');
  });

  it('experienced job: tagged skills, experienced tips, Auto Apply only when tested', () => {
    const job = base({
      role_title: 'Senior Data Engineer',
      experience_required: '3-5 years',
      location_type: 'Remote',
      skills: ['Spark', 'Airflow', 'AWS'],
      application_link: 'https://boards.greenhouse.io/acme/jobs/123',
      apply_check: 'works',
      has_technical_interview: true,
    });
    const s = buildJobSummary(job, { autoApplyEnabled: true });
    expect(s.isFresher).toBe(false);
    expect(s.skills).toEqual(['Spark', 'Airflow', 'AWS']);
    expect(s.skillsFromDescription).toBe(false);
    expect(s.facts[0]).toEqual({ label: 'Who can apply', value: 'Experienced candidates, 3-5 years' });
    expect(s.tips.join(' ')).toMatch(/measure/);
    expect(s.tips.join(' ')).toMatch(/technical interview/);
    expect(s.apply.kind).toBe('auto');
    expect(buildJobSummary({ ...job, apply_check: 'blocked' }, { autoApplyEnabled: true }).apply.kind).toBe('smart');
  });

  it('missing fields are omitted and junk never reaches the text', () => {
    const s = buildJobSummary(base({
      company_name: 'Acme Labs',
      experience_required: 'null',
      qualification: undefined as unknown as string,
      location_city: 'undefined',
      eligible_years: null,
      package_amount: NaN,
      package_type: 'CTC',
      skills: [],
    }));
    expect(s.facts.map((f) => f.label)).toEqual(['Who can apply', 'Location']);
    expect(s.facts[1].value).toBe('Hybrid');
    expect(s.skills).toEqual([]);
    expect(allText(s)).not.toMatch(/undefined|null|NaN/);
    expect(s.metaDescription).toBe(
      'Software Engineer at Acme Labs (Hybrid). Open to freshers. See who can apply and how to apply on PrimoBoost AI.',
    );
  });
});
