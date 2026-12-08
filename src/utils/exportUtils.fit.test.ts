import { describe, it, expect } from 'vitest';
import { exportToPDFBlob, fitResumeToOnePage, mayUseTwoPages } from './exportUtils';
import { defaultExportOptions, gradeLabel } from '../types/export';
import type { ResumeData } from '../types/resume';

const bullet = 'Built and shipped a production feature in React and Node.js used by 2,000 people, cutting load time by 35% with caching.';
const resume = (jobs: number): ResumeData => ({
  name: 'Test Person', phone: '+91 90000 00000', email: 'test@example.com', linkedin: '', github: '',
  summary: 'Engineer with several years of experience building web products.',
  education: [{ degree: 'B.Tech', school: 'Some College', year: '2019 - 2023', cgpa: '8.1' }],
  workExperience: Array.from({ length: jobs }, (_, i) => ({ role: 'Engineer', company: `Company ${i}`, year: '2023', bullets: [bullet, bullet, bullet, bullet] })),
  projects: [], skills: [{ category: 'Languages', count: 2, list: ['TypeScript', 'Python'] }], certifications: [],
});

describe('fitResumeToOnePage', () => {
  it('fits a normal resume that runs to two pages at default size', async () => {
    const fit = await fitResumeToOnePage(resume(3), 'experienced', defaultExportOptions);
    expect(fit.pages).toBe(1);
    expect(fit.options.bodyTextSize).toBeGreaterThanOrEqual(9);
  });

  it('reports the real page count when even the smallest size cannot fit', async () => {
    const fit = await fitResumeToOnePage(resume(15), 'experienced', defaultExportOptions);
    expect(fit.pages).toBeGreaterThan(1);
    expect(fit.options.bodyTextSize).toBe(9);
  });
});

describe('exportToPDFBlob', () => {
  it('downloads a two-page-at-default resume as one page, without the user pressing Fit', async () => {
    const blob = await exportToPDFBlob(resume(3), 'experienced', defaultExportOptions);
    // The test DOM's Blob has no .text(); FileReader reads it the same way.
    const pdf = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.readAsText(blob);
    });
    expect((pdf.match(/\/Type \/Page[^s]/g) || []).length).toBe(1);
  });
});

describe('mayUseTwoPages', () => {
  const senior = (year: string): ResumeData => ({ ...resume(3), workExperience: resume(3).workExperience.map((job) => ({ ...job, year })) });
  it('lets an experienced person with 8+ years run to two pages', () => {
    expect(mayUseTwoPages(senior('2016 - 2019'), 'experienced')).toBe(true); // 3 jobs x 3 years = 9
  });
  it('keeps juniors, freshers and students to one page', () => {
    expect(mayUseTwoPages(senior('2022 - 2023'), 'experienced')).toBe(false);
    expect(mayUseTwoPages(senior('2016 - 2019'), 'fresher')).toBe(false);
    expect(mayUseTwoPages(senior('2016 - 2019'), 'student')).toBe(false);
  });
});

describe('gradeLabel', () => {
  it('calls a % value a percentage', () => {
    expect(gradeLabel('96%')).toBe('Percentage');
    expect(gradeLabel('8.4')).toBe('CGPA');
  });
});
