import { describe, it, expect } from 'vitest';
import { FEED_POSTS, fromUpdate, isJobPost, livePosts, mergePosts, mixJobs, postDate, type FeedPost } from './careerFeed';

describe('career feed', () => {
  it('has unique ids, valid quiz answers and a source on every news post', () => {
    expect(new Set(FEED_POSTS.map((p) => p.id)).size).toBe(FEED_POSTS.length);
    for (const p of FEED_POSTS) {
      expect(p.slides.length).toBeGreaterThan(0);
      if (p.quiz?.answer !== undefined) expect(p.quiz.options[p.quiz.answer]).toBeTruthy();
      if (p.kind === 'news') expect(p.source?.url).toMatch(/^https:/);
    }
  });

  it('hides a post after its last day', () => {
    const p = [{ id: 'x', kind: 'news', slides: ['x'], caption: '', expires: '2026-12-14' }] as FeedPost[];
    expect(livePosts(p, '2026-12-14')).toHaveLength(1);
    expect(livePosts(p, '2026-12-15')).toHaveLength(0);
  });

  it('reads an admin post, and drops links that are not web links', () => {
    const base = { id: '1', title: 'T', description: 'D', content: 'D', category: 'career_tips', metadata: {}, image_url: 'javascript:alert(1)' };
    const p = fromUpdate({ ...base, external_link: 'javascript:alert(1)' } as never);
    expect(p).toMatchObject({ id: 'u-1', kind: 'tips', caption: 'D', images: [] });
    expect(p.source).toBeUndefined();
    expect(fromUpdate({ ...base, metadata: null } as never).slides).toEqual(['T']);
  });

  it('reads an edited post and keeps only safe links', () => {
    const p = fromUpdate({
      id: '1', title: 'T', description: 'D', category: 'x',
      metadata: {
        replaces: 'quiz-train',
        post: { kind: 'tips', label: 'Walk-ins', slides: ['A', '', 'B'], caption: 'C', images: ['https://x/a.png', 'javascript:1'], cta: { label: 'Go', href: '//evil.com' }, quiz: { options: ['a', 'b'], answer: 1, explain: 'e' } },
      },
    } as never);
    expect(p).toMatchObject({ id: 'quiz-train', rowId: '1', label: 'Walk-ins', slides: ['A', 'B'], caption: 'C', images: ['https://x/a.png'], quiz: { answer: 1 } });
    expect(p.cta).toBeUndefined();
  });

  it('puts edits in place, drops removed launch posts and keeps new posts on top', () => {
    const mk = (id: string, extra = {}) => ({ id, kind: 'news', slides: [id], caption: '', ...extra }) as FeedPost;
    const out = mergePosts([mk('b', { hidden: true }), mk('u-9'), mk('a', { caption: 'new' })], [mk('a'), mk('b'), mk('c')]);
    expect(out.map((p) => p.id + p.caption)).toEqual(['u-9', 'anew', 'c']);
  });

  it('lists posts that open one of our job pages under Jobs', () => {
    const mk = (extra: object) => ({ id: 'x', kind: 'news', slides: ['x'], caption: '', ...extra }) as FeedPost;
    expect(isJobPost(mk({ kind: 'job' }))).toBe(true);
    expect(isJobPost(mk({ cta: { label: 'v', href: 'https://primoboostai.in/jobs/22ce9f25' } }))).toBe(true);
    expect(isJobPost(mk({ source: { label: 'v', url: 'https://primoboostai.in/jobs/22ce9f25' } }))).toBe(true);
    expect(isJobPost(mk({ cta: { label: 'v', href: '/jobs' } }))).toBe(false);
    expect(isJobPost(mk({ source: { label: 'v', url: 'https://other.com/jobs/1' } }))).toBe(false);
  });

  it('dates every post in India time', () => {
    expect(mergePosts([]).every((p) => postDate(p))).toBe(true);
    const row = { id: '1', title: 'T', description: 'D', category: 'x', published_at: '2026-12-10T20:00:00Z' };
    for (const metadata of [{}, { post: { slides: ['A'] } }]) expect(postDate(fromUpdate({ ...row, metadata } as never))).toBe('11 Dec 2026');
    expect(postDate({ id: 'x', kind: 'job', slides: ['x'], caption: '' })).toBe('');
  });

  it('mixes jobs in without losing any', () => {
    const mk = (id: string) => ({ id, kind: 'job', slides: [id], caption: '' }) as FeedPost;
    const ids = mixJobs(['a', 'b', 'c', 'd'].map(mk), ['j1', 'j2'].map(mk)).map((p) => p.id);
    expect(ids).toEqual(['a', 'b', 'c', 'j1', 'd', 'j2']);
  });
});
