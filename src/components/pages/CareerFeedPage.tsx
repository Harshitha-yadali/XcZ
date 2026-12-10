import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { Seo } from '../../seo/Seo';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { jobUpdatesService } from '../../services/jobUpdatesService';
import { FEED_POSTS, fromUpdate, livePosts, mixJobs, type FeedKind, type FeedPost } from '../../data/careerFeed';
import { FeedPostCard } from '../feed/FeedPostCard';
import { KINDS } from '../feed/feedStyle';

const NewFeedPost = lazy(() => import('../feed/NewFeedPost').then((m) => ({ default: m.NewFeedPost })));

const SAVED_KEY = 'career-feed-saved';

function readSaved(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(SAVED_KEY) || '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

async function loadJobs(): Promise<FeedPost[]> {
  const { data, error } = await supabase
    .from('job_listings')
    .select('id, company_name, role_title, location_city')
    .eq('is_active', true)
    .order('posted_date', { ascending: false })
    .limit(12);
  if (error) throw error;
  // The same opening is sometimes listed twice, and one company should not fill the feed.
  const seen = new Set<string>();
  return (data || [])
    .filter((j) => !seen.has(j.company_name) && seen.add(j.company_name))
    .slice(0, 5)
    .map((j) => ({
      id: `j-${j.id}`,
      kind: 'job' as const,
      slides: [`**${j.company_name}** is hiring: ${j.role_title.trim()}`],
      caption: j.location_city ? `Location: ${j.location_city}` : 'Open the job to see the location and eligibility.',
      cta: { label: 'View job', href: `/jobs/${j.id}` },
    }));
}

type Filter = 'all' | 'saved' | FeedKind;

export const CareerFeedPage: React.FC = () => {
  const { user } = useAuth();
  // Same rule as AdminRoute. This only shows the button; the database decides who may post.
  const isAdmin = user?.role === 'admin' || user?.email === 'primoboostai@gmail.com';

  const [updates, setUpdates] = useState<FeedPost[]>([]);
  const [jobs, setJobs] = useState<FeedPost[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');
  const [saved, setSaved] = useState<string[]>(readSaved);

  const [writing, setWriting] = useState(false);

  const loadUpdates = useCallback(async () => setUpdates((await jobUpdatesService.getLatestUpdates(30)).map(fromUpdate)), []);

  useEffect(() => {
    // Either can fail on its own; the built-in posts always show.
    Promise.allSettled([loadUpdates(), loadJobs().then(setJobs)]).then((results) => {
      results.forEach((r) => r.status === 'rejected' && console.error('Career feed load failed:', r.reason));
      setLoaded(true);
    });
  }, [loadUpdates]);

  const posts = useMemo(() => mixJobs([...updates, ...livePosts(FEED_POSTS)], jobs), [updates, jobs]);

  // Shared links point at one post: jump to it once everything is on the page.
  useEffect(() => {
    if (loaded && window.location.hash) {
      document.getElementById(decodeURIComponent(window.location.hash.slice(1)))?.scrollIntoView();
    }
  }, [loaded]);

  const toggleSave = (id: string) => {
    const next = saved.includes(id) ? saved.filter((s) => s !== id) : [...saved, id];
    setSaved(next);
    try {
      localStorage.setItem(SAVED_KEY, JSON.stringify(next));
    } catch {
      // Private mode: saved only until the tab closes.
    }
  };

  const shown = posts.filter((p) => filter === 'all' || (filter === 'saved' ? saved.includes(p.id) : p.kind === filter));
  const filters: [Filter, string][] = [
    ['all', 'All'],
    ...(Object.keys(KINDS) as FeedKind[]).map((k): [Filter, string] => [k, KINDS[k].label]),
    ['saved', 'Saved'],
  ];

  return (
    <>
      <Seo
        title="Career Feed - Hiring News, Assessments & Job Tips"
        description="Fresher hiring news, online assessment dates and quizzes, new jobs and resume tips for job seekers in India, in short swipeable posts."
        canonicalPath="/career-feed"
      />
      <div className="min-h-screen bg-surface-deepest lg:pl-16">
        <div className="mx-auto max-w-[494px] px-3 py-6">
          <div className="flex items-center justify-between gap-3">
            <h1 className="text-2xl font-bold text-white">Career Feed</h1>
            {isAdmin && (
              <button type="button" onClick={() => setWriting(true)} className="inline-flex min-h-touch items-center gap-1.5 rounded-lg bg-emerald-500 px-4 text-sm font-bold text-slate-950 hover:bg-emerald-400">
                <Plus className="h-5 w-5" /> New post
              </button>
            )}
          </div>

          <div className="-mx-3 mb-3 mt-4 flex gap-2 overflow-x-auto px-3 pb-1 sm:flex-wrap [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {filters.map(([id, label]) => (
              <button
                key={id}
                type="button"
                aria-pressed={filter === id}
                onClick={() => setFilter(id)}
                className={`min-h-touch shrink-0 rounded-full border px-4 text-sm font-semibold ${
                  filter === id ? 'border-white bg-white text-slate-950' : 'border-slate-600 text-slate-200 hover:border-slate-400'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {shown.map((p) => (
              <FeedPostCard key={p.id} post={p} saved={saved.includes(p.id)} onSave={() => toggleSave(p.id)} />
            ))}
            {shown.length === 0 && (
              <div className="py-12 text-center text-slate-300">
                {filter === 'saved' ? 'Nothing saved yet. Tap the bookmark on a post to keep it here.' : loaded ? 'No posts here yet.' : 'Loading…'}
              </div>
            )}
          </div>
        </div>
      </div>

      {isAdmin && writing && (
        <Suspense fallback={null}>
          <NewFeedPost
            onClose={() => setWriting(false)}
            onPosted={() => {
              setWriting(false);
              setFilter('all');
              window.scrollTo(0, 0);
              loadUpdates().catch((e) => console.error('Career feed reload failed:', e));
            }}
          />
        </Suspense>
      )}
    </>
  );
};
