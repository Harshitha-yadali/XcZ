import { expect, it } from 'vitest';
import { postAuthor } from './constants';
import { articleSchema } from './schema';

it('shows the company for company posts and a real name when one is set', () => {
  for (const n of ['Primoboost AI', 'primoboost', '', null, undefined]) expect(postAuthor(n)).toBe('PrimoBoost AI');
  expect(postAuthor('Asha Rao')).toBe('Asha Rao');
  const base = { path: '/blog/x', headline: 'h', description: 'd', datePublished: '2026-01-01' };
  expect(articleSchema({ ...base, authorName: 'Primoboost AI' }).author['@type']).toBe('Organization');
  expect(articleSchema({ ...base, authorName: 'Asha Rao' }).author['@type']).toBe('Person');
});
