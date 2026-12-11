import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { Seo } from '../../seo/Seo';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { isJobPost, livePosts, mergePosts, mixJobs, postTitle, type FeedPost } from '../../data/careerFeed';
import { FeedPostCard } from '../feed/FeedPostCard';
import { KINDS } from '../feed/feedStyle';
import { ADMIN_POSTS_WAIT_MS, deletePost, loadAdminPosts } from '../feed/feedStore';

const FeedPostEditor = lazy(() => import('../feed/FeedPostEditor').then((m) => ({ default: m.FeedPostEditor })));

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
    .select('id, company_name, role_title, location_city, location_type, eligible_years, experience_required, posted_date')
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
      caption: [
        [j.location_city, j.location_type].some(Boolean) && `Location: ${[j.location_city, j.location_type].filter(Boolean).join(', ')}`,
        j.eligible_years && `Batch: ${j.eligible_years}`,
        j.experience_required && `Experience: ${j.experience_required}`,
      ].filter(Boolean).join('\n') || 'Open the job to see the location and eligibility.',
      date: j.posted_date,
      cta: { label: 'View job', href: `/jobs/${j.id}` },
    }));
}

const categoryOf = (p: FeedPost) => p.label || KINDS[p.kind].label;

export const CareerFeedPage: React.FC = () => {
  const { user } = useAuth();
  // Same rule as AdminRoute. This only shows the button; the database decides who may post.
  const isAdmin = user?.role === 'admin' || user?.email === 'primoboostai@gmail.com';

  const [updates, setUpdates] = useState<FeedPost[]>([]);
  const [jobs, setJobs] = useState<FeedPost[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [filter, setFilter] = useState('All');
  const [saved, setSaved] = useState<string[]>(readSaved);

  /** 'new', or the post being edited. */
  const [editing, setEditing] = useState<'new' | FeedPost | null>(null);

  const loadUpdates = useCallback(async () => setUpdates(await loadAdminPosts()), []);

  useEffect(() => {
    // Either can fail on its own. A slow database must not hide the built-in posts for long.
    const timer = setTimeout(() => setLoaded(true), ADMIN_POSTS_WAIT_MS);
    Promise.allSettled([loadUpdates(), loadJobs().then(setJobs)]).then((results) => {
      results.forEach((r) => r.status === 'rejected' && console.error('Career feed load failed:', r.reason));
      setLoaded(true);
    });
    return () => clearTimeout(timer);
  }, [loadUpdates]);

  // Nothing until loaded: an edited launch post would first flash its old text.
  const posts = useMemo(() => (loaded ? mixJobs(livePosts(mergePosts(updates)), jobs) : []), [loaded, updates, jobs]);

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

  const reload = () => loadUpdates().catch((e) => console.error('Career feed reload failed:', e));

  const remove = async (p: FeedPost) => {
    if (!window.confirm(`Delete this post?\n\n${postTitle(p)}`)) return;
    try {
      await deletePost(p);
      await reload();
    } catch (e) {
      console.error('Career feed delete failed:', e);
      window.alert('Could not delete the post. Please try again.');
    }
  };

  // The usual categories, then any an admin has added.
  const usual = Object.values(KINDS).map((k) => k.label);
  const own = [...new Set(posts.map(categoryOf))].filter((c) => !usual.includes(c));
  const filters = ['All', ...usual, ...own, 'Saved'];
  const shown = posts.filter((p) => filter === 'All' || (filter === 'Saved' ? saved.includes(p.id) : categoryOf(p) === filter || (filter === KINDS.job.label && isJobPost(p))));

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
              <button type="button" onClick={() => setEditing('new')} className="inline-flex min-h-touch items-center gap-1.5 rounded-lg bg-emerald-500 px-4 text-sm font-bold text-slate-950 hover:bg-emerald-400">
                <Plus className="h-5 w-5" /> New post
              </button>
            )}
          </div>

          <div className="-mx-3 mb-3 mt-4 flex gap-2 overflow-x-auto px-3 pb-1 sm:flex-wrap [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {filters.map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={filter === id}
                onClick={() => setFilter(id)}
                className={`min-h-touch shrink-0 rounded-full border px-4 text-sm font-semibold ${
                  filter === id ? 'border-white bg-white text-slate-950' : 'border-slate-600 text-slate-200 hover:border-slate-400'
                }`}
              >
                {id}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {shown.map((p) => (
              <FeedPostCard key={p.id} post={p} saved={saved.includes(p.id)} onSave={() => toggleSave(p.id)} admin={isAdmin && !p.id.startsWith('j-') ? { onEdit: () => setEditing(p), onDelete: () => remove(p) } : undefined} />
            ))}
            {shown.length === 0 && (
              <div className="py-12 text-center text-slate-300">
                {!loaded ? 'Loading…' : filter === 'Saved' ? 'Nothing saved yet. Tap the bookmark on a post to keep it here.' : 'No posts here yet.'}
              </div>
            )}
          </div>
        </div>
      </div>

      {isAdmin && editing && (
        <Suspense fallback={null}>
          <FeedPostEditor
            post={editing === 'new' ? undefined : editing}
            ownCategories={own}
            onClose={() => setEditing(null)}
            onPosted={() => {
              if (editing === 'new') {
                setFilter('All');
                window.scrollTo(0, 0);
              }
              setEditing(null);
              reload();
            }}
          />
        </Suspense>
      )}
    </>
  );
};
