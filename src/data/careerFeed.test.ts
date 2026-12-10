import { describe, it, expect } from 'vitest';
import { FEED_POSTS, fromUpdate, livePosts, mixJobs, type FeedPost } from './careerFeed';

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
    const base = { id: '1', title: 'T', description: 'D', content: 'D', category: 'career_tips', metadata: { images: ['https://x/a.png', 'javascript:alert(1)'] } };
    const p = fromUpdate({ ...base, external_link: 'javascript:alert(1)' } as never);
    expect(p).toMatchObject({ id: 'u-1', kind: 'tips', caption: 'D', images: ['https://x/a.png'] });
    expect(p.source).toBeUndefined();
    expect(fromUpdate({ ...base, metadata: null, image_url: null } as never).images).toEqual([]);
  });

  it('mixes jobs in without losing any', () => {
    const mk = (id: string) => ({ id, kind: 'job', slides: [id], caption: '' }) as FeedPost;
    const ids = mixJobs(['a', 'b', 'c', 'd'].map(mk), ['j1', 'j2'].map(mk)).map((p) => p.id);
    expect(ids).toEqual(['a', 'b', 'c', 'j1', 'd', 'j2']);
  });
});
