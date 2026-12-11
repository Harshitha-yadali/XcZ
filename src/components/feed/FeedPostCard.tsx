import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Bookmark, Check, ChevronLeft, ChevronRight, ExternalLink, Link2, MessageCircle, Pencil, Send, Trash2 } from 'lucide-react';
import { postDate, postTitle, type FeedPost } from '../../data/careerFeed';
import { FEED_LOGO, KINDS } from './feedStyle';

/** Colours the parts written as **like this**. */
function Marked({ text, mark }: { text: string; mark: string }) {
  return <>{text.split('**').map((part, i) => (i % 2 ? <span key={i} className={mark}>{part}</span> : part))}</>;
}

// div, not p, for all card text: the site's global p style would override the card's colour and size.
export const FeedSlide: React.FC<{ post: FeedPost; index: number; /** Small card on the homepage. */ compact?: boolean }> = ({ post, index, compact }) => {
  const { card, mark } = KINDS[post.kind];
  const label = post.label || KINDS[post.kind].label;
  const text = post.slides[index];
  const total = post.slides.length;
  const first = index === 0;
  return (
    <div className={`relative flex aspect-[4/5] w-full shrink-0 snap-center flex-col overflow-hidden ${compact ? 'p-6' : 'p-7 sm:p-9'} ${card}`}>
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full border-[28px] border-current opacity-[0.07]" />
      <div className="relative flex items-center justify-between text-sm font-semibold">
        <span className={mark}>{label}</span>
        {total > 1 && <span className="opacity-80">{index + 1}/{total}</span>}
      </div>

      <div className="relative flex flex-1 flex-col justify-center">
        {post.code && first ? (
          <>
            <div className="mb-4 text-2xl font-extrabold leading-tight sm:text-3xl">What does this print?</div>
            <pre className="overflow-x-auto rounded-xl bg-[#0c0b2b] p-5 font-mono text-lg leading-relaxed text-[#d9d6ff] sm:text-xl">{text}</pre>
          </>
        ) : (
          <>
            {first && post.stat && (
              <div className={`mb-2 text-[4.5rem] font-extrabold leading-none tracking-tight ${compact ? '' : 'sm:text-[5.5rem]'} ${mark}`}>{post.stat}</div>
            )}
            <div
              className={`break-words font-extrabold leading-[1.15] tracking-tight ${
                compact ? (post.stat ? 'text-xl' : 'text-[1.7rem]') : post.stat && first ? 'text-2xl sm:text-3xl' : first && text.length < 90 ? 'text-4xl sm:text-[2.75rem]' : 'text-[1.7rem] sm:text-4xl'
              }`}
            >
              <Marked text={text} mark={mark} />
            </div>
          </>
        )}
      </div>

      <div className="relative flex items-center gap-2.5 text-sm font-semibold">
        <img src={FEED_LOGO} alt="" className="h-7 w-7 rounded-full object-cover" />
        primoboostai.in
        {index < total - 1 && (
          <span className="ml-auto inline-flex items-center gap-1.5">Swipe <ArrowRight className="h-4 w-4" aria-hidden="true" /></span>
        )}
      </div>
    </div>
  );
};

/** `admin`: Edit and Delete buttons, for people who may change the post. */
export const FeedPostCard: React.FC<{ post: FeedPost; saved: boolean; onSave: () => void; admin?: { onEdit: () => void; onDelete: () => void } }> = ({ post, saved, onSave, admin }) => {
  const [slide, setSlide] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const strip = useRef<HTMLDivElement>(null);

  const count = post.images?.length || post.slides.length;
  const title = postTitle(post);
  const link = `https://primoboostai.in/career-feed#${post.id}`;
  const whatsApp = `https://wa.me/?text=${encodeURIComponent(`${title}\n${link}`)}`;

  const go = (by: number) => strip.current?.scrollBy({ left: by * strip.current.clientWidth, behavior: 'smooth' });

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt('Copy this link', link);
    }
  };

  // Phones open their own share sheet (Instagram, WhatsApp, Telegram); other browsers copy the link.
  const share = async () => {
    if (!navigator.share) return copy();
    try {
      await navigator.share({ title, text: title, url: link });
    } catch {
      // Closed the share sheet.
    }
  };

  const icon =
    'inline-flex h-11 w-11 items-center justify-center rounded-full text-white hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400';
  const ctaStyle = 'block rounded-lg bg-emerald-500 px-4 py-3 text-center text-sm font-bold text-slate-950 hover:bg-emerald-400';
  const arrow = 'absolute top-1/2 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-slate-900 shadow md:flex';

  return (
    <article id={post.id} aria-label={title} className="-mx-3 scroll-mt-20 border-b border-slate-800 pb-5 sm:mx-0">
      <header className="flex items-center gap-3 px-3 py-3">
        <img src={FEED_LOGO} alt="" className="h-9 w-9 rounded-full object-cover ring-2 ring-emerald-500 ring-offset-2 ring-offset-surface-deepest" />
        <div className="leading-tight">
          <div className="text-sm font-semibold text-white">primoboostai</div>
          <div className="text-xs text-slate-400">{[post.label || KINDS[post.kind].label, postDate(post)].filter(Boolean).join(' · ')}</div>
        </div>
        {admin && (
          <div className="ml-auto flex">
            <button type="button" className={icon} onClick={admin.onEdit} aria-label="Edit post"><Pencil className="h-5 w-5" /></button>
            <button type="button" className={icon} onClick={admin.onDelete} aria-label="Delete post"><Trash2 className="h-5 w-5" /></button>
          </div>
        )}
      </header>

      <div className="relative overflow-hidden sm:rounded-md">
        <div
          ref={strip}
          className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          tabIndex={count > 1 ? 0 : undefined}
          role={count > 1 ? 'group' : undefined}
          aria-label={count > 1 ? `${count} cards, scroll sideways` : undefined}
          onScroll={(e) => setSlide(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        >
          {post.images?.length
            ? post.images.map((src, i) => (
                <img
                  key={src}
                  src={src}
                  alt={i === 0 ? title : `${title}, image ${i + 1}`}
                  loading="lazy"
                  className="aspect-[4/5] w-full shrink-0 snap-center bg-black object-contain"
                />
              ))
            : post.slides.map((_, i) => <FeedSlide key={i} post={post} index={i} />)}
        </div>
        {slide > 0 && (
          <button type="button" aria-label="Previous card" onClick={() => go(-1)} className={`${arrow} left-2`}><ChevronLeft className="h-5 w-5" /></button>
        )}
        {slide < count - 1 && (
          <button type="button" aria-label="Next card" onClick={() => go(1)} className={`${arrow} right-2`}><ChevronRight className="h-5 w-5" /></button>
        )}
      </div>

      {count > 1 && (
        <div className="flex justify-center gap-1.5 pt-2.5" aria-hidden="true">
          {Array.from({ length: count }, (_, i) => (
            <span key={i} className={`h-1.5 w-1.5 rounded-full ${i === slide ? 'bg-emerald-400' : 'bg-slate-600'}`} />
          ))}
        </div>
      )}

      <div className="flex items-center px-1 pt-1">
        <button type="button" className={icon} onClick={share} aria-label="Share"><Send className="h-6 w-6" /></button>
        <a
          className="inline-flex h-11 items-center gap-2 rounded-full px-3 text-sm font-semibold text-white hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
          href={whatsApp}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Share on WhatsApp"
        >
          <MessageCircle className="h-6 w-6" /> WhatsApp
        </a>
        <button type="button" className={icon} onClick={copy} aria-label="Copy link">
          {copied ? <Check className="h-6 w-6 text-emerald-400" /> : <Link2 className="h-6 w-6" />}
        </button>
        <span role="status" className="text-sm text-emerald-300">{copied ? 'Link copied' : ''}</span>
        <button type="button" className={`${icon} ml-auto`} onClick={onSave} aria-pressed={saved} aria-label="Save">
          <Bookmark className={`h-6 w-6 ${saved ? 'fill-white' : ''}`} />
        </button>
      </div>

      <div className="space-y-3 px-3 pt-1">
        {post.quiz && (
          <div>
            <div className="grid grid-cols-2 gap-2">
              {post.quiz.options.map((opt, i) => {
                const right = picked !== null && i === post.quiz!.answer;
                const wrong = picked === i && post.quiz!.answer !== undefined && !right;
                const chosen = picked === i && post.quiz!.answer === undefined;
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={picked !== null}
                    onClick={() => setPicked(i)}
                    className={`min-h-touch rounded-lg border px-3 py-2 text-sm font-semibold ${
                      right || chosen
                        ? 'border-emerald-400 bg-emerald-900 text-white'
                        : wrong
                          ? 'border-red-400 bg-red-900 text-white'
                          : 'border-slate-600 text-slate-100 enabled:hover:border-slate-400'
                    }`}
                  >
                    {opt}{right ? ' ✓' : wrong ? ' ✗' : ''}
                  </button>
                );
              })}
            </div>
            <div aria-live="polite" className="mt-2 text-sm leading-relaxed text-emerald-200 empty:hidden">{picked !== null ? post.quiz.explain : ''}</div>
          </div>
        )}

        <div className="whitespace-pre-line text-sm leading-relaxed text-slate-100">
          <span className="font-semibold text-white">primoboostai</span> {post.caption}
        </div>
        {!!post.tags?.length && <div className="text-sm text-cyan-300">{post.tags.map((t) => `#${t.replace(/[\s#]+/g, '')}`).join(' ')}</div>}
        {post.source && (
          <a href={post.source.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm text-slate-300 underline hover:text-white">
            {post.source.label} <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
        {post.cta && (post.cta.href.startsWith('/')
          ? <Link to={post.cta.href} className={ctaStyle}>{post.cta.label}</Link>
          : <a href={post.cta.href} target="_blank" rel="noopener noreferrer" className={ctaStyle}>{post.cta.label}</a>)}
      </div>
    </article>
  );
};
