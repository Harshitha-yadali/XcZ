import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Loader2, Plus, Upload, X } from 'lucide-react';
import { KIND_TO_CATEGORY, type FeedKind, type FeedPost } from '../../data/careerFeed';
import { FeedPostCard } from './FeedPostCard';
import { KINDS } from './feedStyle';
import { IMAGE_EXT, savePost, uploadImage } from './feedStore';

const MAX_IMAGES = 10;
const MAX_BYTES = 5 * 1024 * 1024;
const KIND_LIST = (Object.keys(KIND_TO_CATEGORY) as FeedKind[]).filter((k) => k !== 'job');
const NEW = '+new';
const OWN = 'own:';

const isWeb = (v: string) => /^https?:\/\//i.test(v);
const isPage = (v: string) => /^\/(?!\/)/.test(v);

interface Props {
  /** Leave out for a new post. */
  post?: FeedPost;
  ownCategories: string[];
  onClose: () => void;
  onPosted: () => void;
}

/** Admin only: write or change a post, see it exactly as users will, publish. */
export const FeedPostEditor: React.FC<Props> = ({ post, ownCategories, onClose, onPosted }) => {
  const [kind, setKind] = useState<FeedKind>(post?.kind || 'news');
  // A usual kind, one of the admin's own categories, or a brand new one.
  const [category, setCategory] = useState<string>(post?.label ? OWN + post.label : post?.kind || 'news');
  const [newCategory, setNewCategory] = useState('');
  const [slides, setSlides] = useState<string[]>(post?.slides || ['']);
  const [images, setImages] = useState<string[]>(post?.images || []);
  const [caption, setCaption] = useState(post?.caption || '');
  const [tags, setTags] = useState(post?.tags?.join(' ') || '');
  const [link, setLink] = useState(post?.source?.url || '');
  const [linkText, setLinkText] = useState(post?.source?.label || '');
  const [button, setButton] = useState(post?.cta?.label || '');
  const [buttonHref, setButtonHref] = useState(post?.cta?.href || '');
  const [stat, setStat] = useState(post?.stat || '');
  const [code, setCode] = useState(post?.code || false);
  const [options, setOptions] = useState(post?.quiz?.options.join('\n') || '');
  const [answer, setAnswer] = useState(post?.quiz?.answer === undefined ? '' : String(post.quiz.answer));
  const [explain, setExplain] = useState(post?.quiz?.explain || '');
  const [expires, setExpires] = useState(post?.expires || '');
  const [busy, setBusy] = useState<'upload' | 'post' | null>(null);
  const [error, setError] = useState('');

  // The page behind must not scroll while the editor is open.
  useEffect(() => {
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = before; };
  }, []);

  const label = category === NEW ? newCategory.trim() : category.startsWith(OWN) ? category.slice(OWN.length) : undefined;
  const cards = slides.map((s) => s.trim()).filter(Boolean);
  const choices = options.split('\n').map((o) => o.trim()).filter(Boolean);
  const url = link.trim();
  const href = buttonHref.trim();

  const draft: FeedPost = {
    id: post?.id || 'preview',
    rowId: post?.rowId,
    kind,
    label: label || undefined,
    slides: cards.length ? cards : ['Your headline'],
    caption: caption.trim() || 'Your caption',
    tags: tags.split(/[\s,#]+/).filter(Boolean),
    images,
    stat: stat.trim() || undefined,
    code: code || undefined,
    source: isWeb(url) ? { label: linkText.trim() || 'Open link', url } : undefined,
    cta: button.trim() && (isWeb(href) || isPage(href)) ? { label: button.trim(), href } : undefined,
    quiz: choices.length > 1 ? { options: choices, answer: choices[Number(answer)] && answer !== '' ? Number(answer) : undefined, explain: explain.trim() } : undefined,
    expires: expires || undefined,
  };

  const pickCategory = (value: string) => {
    setCategory(value);
    if (value in KINDS) setKind(value as FeedKind);
  };

  const addImages = async (files: File[]) => {
    setError('');
    if (files.length === 0) return;
    if (images.length + files.length > MAX_IMAGES) return setError(`Only ${MAX_IMAGES} images fit in one post.`);
    const bad = files.find((f) => !IMAGE_EXT[f.type] || f.size > MAX_BYTES);
    if (bad) return setError(`${bad.name}: use a PNG or JPG under 5 MB.`);
    setBusy('upload');
    try {
      for (const f of files) {
        const uploaded = await uploadImage(f);
        setImages((prev) => [...prev, uploaded]);
      }
    } catch (e) {
      setError(`Could not upload. ${e instanceof Error ? e.message : ''}`);
    } finally {
      setBusy(null);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cards.length) return setError('Write a headline.');
    if (category === NEW && !label) return setError('Give the new category a name.');
    if (url && !isWeb(url)) return setError('The link must start with https://');
    if (!!button.trim() !== !!href) return setError('A button needs both its text and its link.');
    if (href && !isWeb(href) && !isPage(href)) return setError('The button link must start with / or https://');
    if (choices.length === 1) return setError('A quiz needs at least two options.');
    if (choices.length > 1 && !explain.trim()) return setError('Write what users see after they pick an option.');
    setBusy('post');
    setError('');
    try {
      await savePost(draft);
      onPosted();
    } catch (err) {
      setError(`Could not save. ${(err as { message?: string })?.message || ''}`);
      setBusy(null);
    }
  };

  const field = 'mt-1 w-full rounded-lg border border-slate-600 bg-surface-deepest px-3 py-2.5 text-base text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none';
  const title = 'block text-sm font-semibold text-slate-200';
  const small = 'inline-flex min-h-touch items-center gap-1.5 rounded-lg border border-slate-600 px-3 text-sm text-slate-200 hover:border-slate-400';
  const extras = !!(post?.source || post?.cta || post?.quiz || post?.stat || post?.expires || post?.code);

  return (
    <div role="dialog" aria-modal="true" aria-label={post ? 'Edit post' : 'New post'} className="fixed inset-0 z-[100] overflow-y-auto bg-surface-deepest">
      <div className="mx-auto max-w-5xl px-4 py-6">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-2xl font-bold text-white">{post ? 'Edit post' : 'New post'}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="inline-flex h-11 w-11 items-center justify-center rounded-full text-white hover:bg-slate-800"><X className="h-6 w-6" /></button>
        </div>

        <div className="grid gap-10 md:grid-cols-[1fr_400px]">
          <form onSubmit={submit} className="space-y-5">
            <label className={title}>
              Category
              <select value={category} onChange={(e) => pickCategory(e.target.value)} className={field}>
                {KIND_LIST.map((k) => <option key={k} value={k}>{KINDS[k].label}</option>)}
                {[...new Set([...ownCategories, ...(post?.label ? [post.label] : [])])].map((c) => <option key={c} value={OWN + c}>{c}</option>)}
                <option value={NEW}>+ Add a new category</option>
              </select>
            </label>
            {category === NEW && (
              <label className={title}>
                New category name
                <input maxLength={24} value={newCategory} onChange={(e) => setNewCategory(e.target.value)} className={field} placeholder="Walk-in drives" />
              </label>
            )}
            {label !== undefined && (
              <div>
                <div className={title}>Card colour</div>
                <div className="mt-1 flex flex-wrap gap-2">
                  {KIND_LIST.map((k) => (
                    <button
                      key={k}
                      type="button"
                      aria-label={`${KINDS[k].label} colour`}
                      aria-pressed={kind === k}
                      onClick={() => setKind(k)}
                      className={`h-11 w-11 rounded-full border border-slate-600 ${KINDS[k].card} ${kind === k ? 'ring-2 ring-white ring-offset-2 ring-offset-surface-deepest' : ''}`}
                    >
                      Aa
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <div className={title}>Images (optional)</div>
              <label className="mt-1 flex min-h-touch cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-slate-500 px-4 py-5 text-sm text-slate-200 focus-within:border-emerald-400 hover:border-emerald-400">
                {busy === 'upload' ? <Loader2 className="h-5 w-5 animate-spin" /> : <Upload className="h-5 w-5" />}
                {busy === 'upload' ? 'Uploading…' : 'Choose images, PNG or JPG, 1080 × 1350 looks best'}
                <input
                  type="file"
                  accept="image/png,image/jpeg"
                  multiple
                  disabled={busy !== null}
                  className="sr-only"
                  onChange={(e) => {
                    const files = Array.from(e.target.files || []);
                    e.target.value = '';
                    addImages(files);
                  }}
                />
              </label>
              {images.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-3">
                  {images.map((src, i) => (
                    <div key={src} className="w-16">
                      <img src={src} alt={`Image ${i + 1}`} className="h-20 w-16 rounded-md object-cover" />
                      <button type="button" aria-label={`Remove image ${i + 1}`} onClick={() => setImages(images.filter((s) => s !== src))} className="w-full py-1 text-xs text-slate-300 underline">Remove</button>
                    </div>
                  ))}
                </div>
              )}
              <div className="mt-2 text-sm text-slate-400">Images replace the cards below. No images? The cards are shown.</div>
            </div>

            <div className="space-y-3">
              {slides.map((s, i) => (
                <div key={i}>
                  <label className={title}>
                    {i === 0 ? 'Headline (card 1)' : `Card ${i + 1}`}
                    <textarea rows={2} maxLength={240} required={i === 0} value={s} onChange={(e) => setSlides(slides.map((x, j) => (j === i ? e.target.value : x)))} className={field} placeholder={i === 0 ? 'Infosys opens applications for **2027 batch**' : ''} />
                  </label>
                  {i > 0 && (
                    <div className="mt-1 flex gap-2">
                      <button type="button" className={small} aria-label={`Move card ${i + 1} up`} onClick={() => setSlides(slides.map((x, j) => (j === i - 1 ? slides[i] : j === i ? slides[i - 1] : x)))}><ChevronUp className="h-4 w-4" /> Up</button>
                      {i < slides.length - 1 && (
                        <button type="button" className={small} aria-label={`Move card ${i + 1} down`} onClick={() => setSlides(slides.map((x, j) => (j === i + 1 ? slides[i] : j === i ? slides[i + 1] : x)))}><ChevronDown className="h-4 w-4" /> Down</button>
                      )}
                      <button type="button" className={small} aria-label={`Remove card ${i + 1}`} onClick={() => setSlides(slides.filter((_, j) => j !== i))}><X className="h-4 w-4" /> Remove</button>
                    </div>
                  )}
                </div>
              ))}
              <button type="button" className={small} disabled={slides.length >= 10} onClick={() => setSlides([...slides, ''])}><Plus className="h-4 w-4" /> Add a card</button>
              <div className="text-sm text-slate-400">Put **stars** around words to colour them.</div>
            </div>

            <label className={title}>
              Caption
              <textarea required rows={5} value={caption} onChange={(e) => setCaption(e.target.value)} className={field} />
            </label>
            <label className={title}>
              Hashtags (optional)
              <input value={tags} onChange={(e) => setTags(e.target.value)} className={field} placeholder="Infosys FresherHiring" />
            </label>

            <details open={extras} className="rounded-lg border border-slate-700 p-4">
              <summary className="cursor-pointer text-sm font-semibold text-white">More: link, button, quiz, last day</summary>
              <div className="mt-4 space-y-4">
                <label className={title}>Link<input type="url" value={link} onChange={(e) => setLink(e.target.value)} className={field} placeholder="https://" /></label>
                <label className={title}>Link text<input value={linkText} onChange={(e) => setLinkText(e.target.value)} className={field} placeholder="Source: company careers page" /></label>
                <label className={title}>Button text<input value={button} onChange={(e) => setButton(e.target.value)} className={field} placeholder="Check my resume score" /></label>
                <label className={title}>Button link<input value={buttonHref} onChange={(e) => setButtonHref(e.target.value)} className={field} placeholder="/score-checker" /></label>
                <label className={title}>Quiz options, one per line<textarea rows={4} value={options} onChange={(e) => { setOptions(e.target.value); setAnswer(''); }} className={field} /></label>
                {choices.length > 1 && (
                  <>
                    <label className={title}>
                      Right answer
                      <select value={answer} onChange={(e) => setAnswer(e.target.value)} className={field}>
                        <option value="">No right answer (opinion)</option>
                        {choices.map((c, i) => <option key={i} value={i}>{c}</option>)}
                      </select>
                    </label>
                    <label className={title}>Shown after they pick<textarea rows={3} value={explain} onChange={(e) => setExplain(e.target.value)} className={field} /></label>
                  </>
                )}
                <label className={title}>Big number above the headline<input maxLength={8} value={stat} onChange={(e) => setStat(e.target.value)} className={field} placeholder="20,000" /></label>
                <label className={title}>Last day to show this post<input type="date" value={expires} onChange={(e) => setExpires(e.target.value)} className={field} /></label>
                <label className="flex min-h-touch items-center gap-2 text-sm font-semibold text-slate-200"><input type="checkbox" checked={code} onChange={(e) => setCode(e.target.checked)} className="h-5 w-5" /> Card 1 is code</label>
              </div>
            </details>

            {error && <div role="alert" className="rounded-lg bg-red-900 px-4 py-3 text-sm text-white">{error}</div>}

            <button type="submit" disabled={busy !== null} className="w-full rounded-lg bg-emerald-500 px-4 py-3 font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50">
              {busy === 'post' ? 'Saving…' : post ? 'Save changes' : 'Publish post'}
            </button>
          </form>

          <div>
            <div className="mb-2 text-sm font-semibold text-slate-400">Preview</div>
            <FeedPostCard post={{ ...draft, id: 'preview' }} saved={false} onSave={() => {}} />
          </div>
        </div>
      </div>
    </div>
  );
};
