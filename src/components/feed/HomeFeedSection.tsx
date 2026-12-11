import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { livePosts, mergePosts, postTitle, type FeedPost } from '../../data/careerFeed';
import { FeedSlide } from './FeedPostCard';
import { ADMIN_POSTS_WAIT_MS, loadAdminPosts } from './feedStore';

/** Homepage strip: the newest feed posts, one tap from the full feed. */
export const HomeFeedSection: React.FC = () => {
  const [admin, setAdmin] = useState<FeedPost[]>([]);

  // Today's posts first: do not flash the built-in ones while they load.
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setReady(true), ADMIN_POSTS_WAIT_MS);
    loadAdminPosts().then(setAdmin).catch((e) => console.error('Home feed load failed:', e)).finally(() => setReady(true));
    return () => clearTimeout(timer);
  }, []);

  const posts = livePosts(mergePosts(admin)).slice(0, 8);

  return (
    <section id="career-feed" className="relative px-4 py-14 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-balance text-3xl font-semibold tracking-[-0.035em] text-white sm:text-4xl">Career Feed</h2>
            <div className="mt-2 text-base text-slate-300">Hiring news, assessments, new skills and tips for freshers.</div>
          </div>
          <Link to="/career-feed" className="inline-flex min-h-touch items-center gap-2 rounded-lg border border-slate-600 px-4 text-sm font-semibold text-white hover:border-white">
            See all posts <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <ul className="mt-6 flex snap-x gap-4 overflow-x-auto pb-3">
          {!ready && [0, 1, 2, 3].map((i) => <li key={i} aria-hidden="true" className="aspect-[4/5] w-[280px] shrink-0 rounded-xl bg-slate-800/60 sm:w-[320px]" />)}
          {ready && posts.map((p) => (
            <li key={p.id} className="w-[280px] shrink-0 snap-start sm:w-[320px]">
              <Link to={`/career-feed#${p.id}`} aria-label={postTitle(p)} className="block overflow-hidden rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400">
                {p.images?.length ? (
                  <img src={p.images[0]} alt="" loading="lazy" className="aspect-[4/5] w-full bg-black object-cover" />
                ) : (
                  <FeedSlide post={{ ...p, slides: [p.slides[0]] }} index={0} compact />
                )}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};
