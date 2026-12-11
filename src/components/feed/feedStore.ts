import { supabase } from '../../lib/supabaseClient';
import { jobUpdatesService } from '../../services/jobUpdatesService';
import { FEED_POSTS, KIND_TO_CATEGORY, fromUpdate, postTitle, type FeedPost } from '../../data/careerFeed';

export const IMAGE_EXT: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpg' };

/** Bucket and admin-only upload rule: migration 20261211120000_feed_images_bucket.sql. */
export async function uploadImage(file: File): Promise<string> {
  const path = `feed-${Date.now()}-${Math.random().toString(36).slice(2, 9)}.${IMAGE_EXT[file.type]}`;
  const bucket = supabase.storage.from('feed-images');
  const { error } = await bucket.upload(path, file, { cacheControl: '31536000', upsert: false });
  if (error) throw new Error(`${file.name}: ${error.message}`);
  return bucket.getPublicUrl(path).data.publicUrl;
}

/** How long to wait for admin posts before showing the built-in ones alone. */
export const ADMIN_POSTS_WAIT_MS = 5000;

// ponytail: newest 200 rows; add paging when the feed passes that.
export const loadAdminPosts = async () => (await jobUpdatesService.getLatestUpdates(200)).map(fromUpdate);

const isLaunchPost = (id: string) => FEED_POSTS.some((p) => p.id === id);

/** Adds the post, or saves changes to it. The database only lets admins do this. */
export async function savePost(post: FeedPost): Promise<void> {
  const { id, rowId, hidden, ...content } = post;
  const row = {
    title: postTitle(post),
    description: post.caption,
    content: post.caption,
    category: KIND_TO_CATEGORY[post.kind],
    image_url: post.images?.[0],
    external_link: post.source?.url,
    metadata: { post: content, tags: post.tags || [], ...(isLaunchPost(id) && { replaces: id }), ...(hidden && { hidden }) },
  };
  if (rowId) await jobUpdatesService.updateUpdate(rowId, row);
  else await jobUpdatesService.createUpdate({ ...row, is_featured: false, is_active: true, published_at: new Date().toISOString() });
}

/** Launch posts live in the code, so deleting one saves a row that hides it. */
export async function deletePost(post: FeedPost): Promise<void> {
  if (isLaunchPost(post.id)) await savePost({ ...post, hidden: true });
  else if (post.rowId) await jobUpdatesService.deleteUpdate(post.rowId);
}
