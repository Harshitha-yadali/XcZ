import { describe, it, expect } from 'vitest';
import {
  getGuidedSteps, validateGuidedStep, isStepOptional, createEmptyResume,
  normalizeDraft, flattenTextOptions, mergeSkillOptions, withHttps, toTitleCase, mergeSkillLists,
} from './guidedBuilderSteps';

const base = () => createEmptyResume();

describe('getGuidedSteps', () => {
  it('puts education, projects and skills before work experience for freshers', () => {
    const s = getGuidedSteps('fresher');
    expect(s.indexOf('education')).toBeLessThan(s.indexOf('work_experience'));
    expect(s.indexOf('projects')).toBeLessThan(s.indexOf('work_experience'));
    expect(s.indexOf('skills')).toBeLessThan(s.indexOf('work_experience'));
    expect(s[s.length - 1]).toBe('final_resume');
  });
  it('puts work experience first for experienced users and keeps the same steps', () => {
    const e = getGuidedSteps('experienced');
    expect(e.indexOf('work_experience')).toBeLessThan(e.indexOf('education'));
    expect([...e].sort()).toEqual([...getGuidedSteps('fresher')].sort());
  });
  it('asks for the objective/summary only after the main sections, so AI has facts to use', () => {
    for (const t of ['fresher', 'student', 'experienced'] as const) {
      const s = getGuidedSteps(t);
      for (const main of ['education', 'projects', 'skills', 'work_experience'] as const) {
        expect(s.indexOf(main)).toBeLessThan(s.indexOf('objective_summary'));
      }
    }
  });
  it('returns a stable array (no new reference per call)', () => {
    expect(getGuidedSteps('student')).toBe(getGuidedSteps('student'));
  });
});

describe('validateGuidedStep', () => {
  it('requires name and a valid email', () => {
    const r = base();
    expect(validateGuidedStep('profile', r, 'fresher')).toMatch(/name/);
    r.name = 'Test Fresher';
    expect(validateGuidedStep('profile', r, 'fresher')).toMatch(/role you are applying for/);
    r.targetRole = 'Java Developer';
    r.email = 'not-an-email';
    expect(validateGuidedStep('profile', r, 'fresher')).toMatch(/valid email/);
    r.email = 'test.fresher@example.com';
    expect(validateGuidedStep('profile', r, 'fresher')).toBeNull();
  });

  it('checks objective for freshers and summary for experienced', () => {
    const r = base();
    r.careerObjective = 'Aspiring developer.';
    expect(validateGuidedStep('objective_summary', r, 'fresher')).toBeNull();
    expect(validateGuidedStep('objective_summary', r, 'experienced')).toMatch(/summary/);
  });

  it('accepts an objective stored as an array by older versions', () => {
    const r = base();
    (r as any).careerObjective = ['Aspiring developer.'];
    expect(validateGuidedStep('objective_summary', r, 'fresher')).toBeNull();
  });

  it('lets freshers skip work experience and certifications, but not experienced users', () => {
    const r = base();
    expect(validateGuidedStep('work_experience', r, 'fresher')).toBeNull();
    expect(validateGuidedStep('certifications', r, 'fresher')).toBeNull();
    expect(validateGuidedStep('work_experience', r, 'experienced')).toMatch(/job/);
    expect(isStepOptional('work_experience', 'student')).toBe(true);
    expect(isStepOptional('projects', 'experienced')).toBe(true);
  });

  it('requires a complete education entry and a project with a description line', () => {
    const r = base();
    r.education = [{ degree: 'B.Tech', school: 'Example College', year: '' }];
    expect(validateGuidedStep('education', r, 'fresher')).not.toBeNull();
    r.education[0].year = '2021-2025';
    expect(validateGuidedStep('education', r, 'fresher')).toBeNull();

    r.projects = [{ title: 'Todo App', bullets: [''] }];
    expect(validateGuidedStep('projects', r, 'fresher')).not.toBeNull();
    r.projects[0].bullets = ['Built with React'];
    expect(validateGuidedStep('projects', r, 'fresher')).toBeNull();
  });

  it('requires one skill in a named category', () => {
    const r = base();
    r.skills = [{ category: 'Languages', count: 0, list: [' '] }];
    expect(validateGuidedStep('skills', r, 'fresher')).not.toBeNull();
    r.skills[0].list = ['Python'];
    expect(validateGuidedStep('skills', r, 'fresher')).toBeNull();
  });
});

describe('normalizeDraft', () => {
  it('turns array text fields back into strings and fills missing arrays', () => {
    const d = normalizeDraft({ name: 'Test Fresher', careerObjective: ['Seeking a role.'], projects: [{ title: 'X' }] });
    expect(d.careerObjective).toBe('Seeking a role.');
    expect(d.education).toEqual([]);
    expect(d.projects[0].bullets).toEqual([]);
  });
  it('survives garbage', () => {
    expect(normalizeDraft(null).name).toBe('');
    expect(normalizeDraft('x').skills).toEqual([]);
  });
});

describe('AI option shaping', () => {
  it('flattens string[][] variations into one string per option', () => {
    expect(flattenTextOptions([['First objective.'], ['Second objective.'], ['']])).toEqual(['First objective.', 'Second objective.']);
  });
  it('merges one-skill options into a single deduplicated list', () => {
    expect(mergeSkillOptions([['Python'], ['SQL'], ['Python']])).toEqual([['Python', 'SQL']]);
    expect(mergeSkillOptions([['a', 'b'], ['c', 'd']])).toEqual([['a', 'b'], ['c', 'd']]);
  });
});

describe('withHttps', () => {
  it('adds https:// once and leaves full or empty links alone', () => {
    expect(withHttps('linkedin.com/in/a')).toBe('https://linkedin.com/in/a');
    expect(withHttps('https://linkedin.com/in/a')).toBe('https://linkedin.com/in/a');
    expect(withHttps('HTTP://x.com ')).toBe('HTTP://x.com');
    expect(withHttps('  ')).toBe('');
  });
});

describe('toTitleCase', () => {
  it('capitalizes first letters but keeps acronyms and mixed case as typed', () => {
    expect(toTitleCase('B.Tech in Electronics and Communication Engineering (ECE)'))
      .toBe('B.Tech in Electronics and Communication Engineering (ECE)');
    expect(toTitleCase('IoT plant watering system with ESP32')).toBe('IoT Plant Watering System with ESP32');
    expect(toTitleCase('software engineer at TCS')).toBe('Software Engineer at TCS');
    expect(toTitleCase('kite labs pvt ltd')).toBe('Kite Labs Pvt. Ltd.');
  });
});

describe('mergeSkillLists', () => {
  it('splits typed comma lists and drops duplicates without losing typed skills', () => {
    expect(mergeSkillLists(['C, Python, React, SQL'], ['C', 'python', 'React', 'Git']))
      .toEqual(['C', 'Python', 'React', 'SQL', 'Git']);
    expect(mergeSkillLists(['Java, Spring Boot'], ['Docker'])).toEqual(['Java', 'Spring Boot', 'Docker']);
    expect(mergeSkillLists([], [])).toEqual([]);
  });
});
