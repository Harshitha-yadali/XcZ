import type { FeedKind } from '../../data/careerFeed';

export const FEED_LOGO =
  'https://res.cloudinary.com/dlkovvlud/image/upload/w_160,c_fill,ar_1:1,g_auto/v1751536902/a-modern-logo-design-featuring-primoboos_XhhkS8E_Q5iOwxbAXB4CqQ_HnpCsJn4S1yrhb826jmMDw_nmycqj.jpg';

/** One look per kind: card background + text, and the colour of the **highlighted** words. */
export const KINDS: Record<FeedKind, { label: string; card: string; mark: string }> = {
  news: { label: 'Hiring news', card: 'bg-[#0a3a2c] text-white', mark: 'text-[#6ff0b2]' },
  job: { label: 'Jobs', card: 'bg-[#eef4fc] text-[#0b1b33]', mark: 'text-[#0a55b8]' },
  skills: { label: 'Skills & AI', card: 'bg-[#0d0f12] text-white', mark: 'text-[#ff9d6e]' },
  assessment: { label: 'Assessments', card: 'bg-[#1d1a56] text-white', mark: 'text-[#bdb8ff]' },
  tips: { label: 'Tips', card: 'bg-[#fff1cc] text-[#201703]', mark: 'text-[#a63c06]' },
  discussion: { label: 'Discuss', card: 'bg-[#58112f] text-white', mark: 'text-[#ffb0c6]' },
};
