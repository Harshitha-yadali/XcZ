-- Drop "2025" from old blog titles (posts were written in 2025; the year made
-- the blog look stale). Slugs stay the same so existing links keep working.
BEGIN;
UPDATE blog_posts SET title = v.new_title,
  meta_title = CASE WHEN meta_title IS NULL OR meta_title ILIKE '%2025%' THEN left(v.new_title, 60) ELSE meta_title END,
  updated_at = now()
FROM (VALUES
  ('The Rise of Green Jobs:%', 'The Rise of Green Jobs: How Sustainability Is Shaping Careers'),
  ('Where the Best Opportunities Are Hiding:%', 'Where the Best Opportunities Are Hiding: Smart Career Moves to Make'),
  ('AI-Powered Job Search in 2025:%', 'AI-Powered Job Search: How Smart Tools Are Changing How You Get Hired'),
  ('Primo Boost – Professional Resume Services for 2025%', 'Primo Boost – Professional Resume Services'),
  ('The Hidden Power of LinkedIn Endorsements%2025%', 'The Hidden Power of LinkedIn Endorsements and Recommendations'),
  ('The Rise of Skill-Based Hiring:%', 'The Rise of Skill-Based Hiring: What Matters Beyond Your Degree'),
  ('The Future of Job Search 2025:%', 'The Future of Job Search: Portfolios Are Replacing Resumes'),
  ('From Fresher to Freelancer:%', 'From Fresher to Freelancer: How to Build Your Own Career Path'),
  ('The 2025 Hiring Hack:%', 'The Hiring Hack Most Freshers Miss: Don’t Skip the Cover Letter'),
  ('The Layoff Survival Playbook:%2025%', 'The Layoff Survival Playbook: How AI Helps You Bounce Back Faster'),
  ('What IT Companies Really Want from Freshers in 2025%', 'What IT Companies Really Want from Freshers'),
  ('Should You Add a Career Objective on Your Resume in 2025?%', 'Should You Add a Career Objective on Your Resume?')
) AS v(pattern, new_title)
WHERE blog_posts.title LIKE v.pattern AND blog_posts.title LIKE '%2025%';
COMMIT;
