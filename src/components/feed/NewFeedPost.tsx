import React, { useState } from 'react';
import { Loader2, Upload, X } from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';
import { jobUpdatesService } from '../../services/jobUpdatesService';
import { KIND_TO_CATEGORY, type FeedKind, type FeedPost } from '../../data/careerFeed';
import { FeedPostCard } from './FeedPostCard';
import { KINDS } from './feedStyle';

const MAX_IMAGES = 10;
const MAX_BYTES = 5 * 1024 * 1024;
const EXT: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpg' };

/** Bucket and admin-only upload rule: migration 20261211120000_feed_images_bucket.sql. */
async function uploadImage(file: File): Promise<string> {
  const path = `feed-${Date.now()}-${Math.random().toString(36).slice(2, 9)}.${EXT[file.type]}`;
  const bucket = supabase.storage.from('feed-images');
  const { error } = await bucket.upload(path, file, { cacheControl: '31536000', upsert: false });
  if (error) throw new Error(`${file.name}: ${error.message}`);
  return bucket.getPublicUrl(path).data.publicUrl;
}

/** Admin only: write a post, see it exactly as users will, publish. */
export const NewFeedPost: React.FC<{ onClose: () => void; onPosted: () => void }> = ({ onClose, onPosted }) => {
  const [kind, setKind] = useState<FeedKind>('news');
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [link, setLink] = useState('');
  const [tags, setTags] = useState('');
  const [busy, setBusy] = useState<'upload' | 'post' | null>(null);
  const [error, setError] = useState('');

  const tagList = tags.split(/[\s,#]+/).filter(Boolean);
  const url = link.trim();

  const addImages = async (files: File[]) => {
    setError('');
    if (files.length === 0) return;
    if (images.length + files.length > MAX_IMAGES) return setError(`Only ${MAX_IMAGES} images fit in one post.`);
    const bad = files.find((f) => !EXT[f.type] || f.size > MAX_BYTES);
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
    if (url && !/^https?:\/\//i.test(url)) return setError('The link must start with https://');
    setBusy('post');
    setError('');
    try {
      await jobUpdatesService.createUpdate({
        title: title.trim(),
        description: caption.trim(),
        content: caption.trim(),
        category: KIND_TO_CATEGORY[kind],
        metadata: { tags: tagList, images },
        image_url: images[0],
        external_link: url || undefined,
        is_featured: false,
        is_active: true,
        published_at: new Date().toISOString(),
      });
      onPosted();
    } catch (err) {
      setError(`Could not publish. ${(err as { message?: string })?.message || ''}`);
      setBusy(null);
    }
  };

  const preview: FeedPost = {
    id: 'preview',
    kind,
    slides: [title.trim() || 'Your headline'],
    caption: caption.trim() || 'Your caption',
    tags: tagList,
    images,
    source: /^https?:\/\//i.test(url) ? { label: 'Open link', url } : undefined,
  };

  const field = 'mt-1 w-full rounded-lg border border-slate-600 bg-surface-deepest px-3 py-2.5 text-base text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none';
  const label = 'block text-sm font-semibold text-slate-200';

  return (
    <div role="dialog" aria-modal="true" aria-label="New post" className="fixed inset-0 z-[100] overflow-y-auto bg-surface-deepest">
      <div className="mx-auto max-w-5xl px-4 py-6">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-2xl font-bold text-white">New post</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="inline-flex h-11 w-11 items-center justify-center rounded-full text-white hover:bg-slate-800"><X className="h-6 w-6" /></button>
        </div>

        <div className="grid gap-10 md:grid-cols-[1fr_400px]">
          <form onSubmit={submit} className="space-y-5">
            <label className={label}>
              Post type
              <select value={kind} onChange={(e) => setKind(e.target.value as FeedKind)} className={field}>
                {(Object.keys(KIND_TO_CATEGORY) as FeedKind[]).filter((k) => k !== 'job').map((k) => (
                  <option key={k} value={k}>{KINDS[k].label}</option>
                ))}
              </select>
            </label>

            <div>
              <div className={label}>Images (optional)</div>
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
                <div className="mt-3 flex flex-wrap gap-2">
                  {images.map((src, i) => (
                    <div key={src} className="relative">
                      <img src={src} alt={`Image ${i + 1}`} className="h-20 w-16 rounded-md object-cover" />
                      <button
                        type="button"
                        aria-label={`Remove image ${i + 1}`}
                        onClick={() => setImages(images.filter((s) => s !== src))}
                        className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full bg-white text-slate-900"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <div className="mt-2 text-sm text-slate-400">No image? Your headline becomes the card. Put **stars** around words to colour them.</div>
            </div>

            <label className={label}>
              Headline
              <input required maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} className={field} placeholder="Infosys opens applications for **2027 batch**" />
            </label>
            <label className={label}>
              Caption
              <textarea required rows={5} value={caption} onChange={(e) => setCaption(e.target.value)} className={field} />
            </label>
            <label className={label}>
              Link (optional)
              <input type="url" value={link} onChange={(e) => setLink(e.target.value)} className={field} placeholder="https://" />
            </label>
            <label className={label}>
              Hashtags (optional)
              <input value={tags} onChange={(e) => setTags(e.target.value)} className={field} placeholder="Infosys FresherHiring" />
            </label>

            {error && <div role="alert" className="rounded-lg bg-red-900 px-4 py-3 text-sm text-white">{error}</div>}

            <button type="submit" disabled={busy !== null} className="w-full rounded-lg bg-emerald-500 px-4 py-3 font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50">
              {busy === 'post' ? 'Publishing…' : 'Publish post'}
            </button>
            <a href="/admin/job-updates" className="block text-center text-sm text-slate-300 underline">Edit, hide or delete old posts</a>
          </form>

          <div>
            <div className="mb-2 text-sm font-semibold text-slate-400">Preview</div>
            <FeedPostCard post={preview} saved={false} onSave={() => {}} />
          </div>
        </div>
      </div>
    </div>
  );
};
