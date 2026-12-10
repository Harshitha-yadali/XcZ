-- Pictures for /career-feed posts: anyone can see them, only admins can upload.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('feed-images', 'feed-images', true, 5242880, array['image/png', 'image/jpeg'])
on conflict (id) do nothing;

drop policy if exists "Admins upload feed images" on storage.objects;
create policy "Admins upload feed images" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'feed-images' and public.is_admin(auth.uid()));
