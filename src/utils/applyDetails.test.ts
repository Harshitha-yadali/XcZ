import { describe, expect, it } from 'vitest';
import { detailsFromResume } from './applyDetails';

describe('detailsFromResume', () => {
  it('reads a one-line resume', () => {
    expect(detailsFromResume('RAVI KUMAR Hyderabad, India | +91 98765-43210 | ravi@example.com EDUCATION Bachelor of Technology in Computer Science and Engineering, Sree Vidya Institute of Technology, 2021 - 2025 CGPA 8.1', 2025)).toEqual({
      phone: '+91 9876543210', city: 'Hyderabad', degree: 'Bachelor of Technology in Computer Science and Engineering', school: 'Sree Vidya Institute of Technology', year: '2025',
    });
  });
  it('reads short degree names', () => {
    const found = detailsFromResume('Asha 9876543210 Pune Education B.Tech - Information Technology Anna University');
    expect(found.degree).toBe('B.Tech in Information Technology');
    expect(found.school).toContain('Anna University');
  });
  it('does not run the degree into the college name', () => {
    expect(detailsFromResume('EDUCATION B.Tech in Computer Science and Engineering Sree Vidya Institute of Technology').school).toBe('Sree Vidya Institute of Technology');
  });
  it('does not take a city or number from further down', () => {
    const found = detailsFromResume(`Asha asha@example.com ${'worked on things '.repeat(40)} Chennai 9876543210`);
    expect(found.city).toBe('');
    expect(found.phone).toBe('');
  });
  it('leaves everything blank rather than guessing', () => {
    expect(detailsFromResume('')).toEqual({ phone: '', city: '', degree: '', school: '', year: '' });
  });
});
