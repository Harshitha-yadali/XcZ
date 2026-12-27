// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { render, type OpenJob } from '../entry-server';

const job: OpenJob = {
  id: 'abc', role_title: 'QA Intern', company_name: 'Acme', location_type: 'Remote', location_city: undefined,
  experience_required: 'Freshers', qualification: 'Any degree',
  short_description: `<p>Test web apps.</p> ${'word '.repeat(200)}`, posted_date: '2026-12-27T00:00:00Z',
};

describe('/jobs static page', () => {
  it('lists open jobs with a link and plain, shortened text', () => {
    const { html } = render('/jobs', { jobs: [job] });
    expect(html).toContain('<a href="/jobs/abc">QA Intern at Acme</a>');
    expect(html).toContain('Test web apps.');
    expect(html).not.toContain('&lt;p&gt;');
    expect(html.match(/word/g)!.length).toBeLessThan(70);
  });

  it('shows no job section when the build has no jobs', () => {
    expect(render('/jobs').html).not.toContain('Newest openings');
  });
});
