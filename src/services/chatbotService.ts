import { SUPABASE_ANON_KEY, fetchWithSupabaseFallback, getSupabaseEdgeFunctionUrl } from '../config/env';
import { FREE_OPENROUTER_MODELS } from './openrouterModelConfig';

const AI_PROXY_URL = getSupabaseEdgeFunctionUrl('ai-proxy');

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

// The only facts the bot may state. Keep in line with src/config/jdOptimizationTiers.ts,
// the home page pricing cards and src/data/tutorials.ts.
const FACTS = `PrimoBoost AI (primoboostai.in) helps job seekers in India, mostly freshers: resume ATS score, resume tailoring to a job, a resume builder, job listings with Auto Apply, LinkedIn profile optimizer and AI mock interviews.

Prices:
- Resume Score Checker (/score-checker): upload resume + paste the job description, get a match score out of 100 and what to fix. First check free once per account, then Rs.9 per check.
- JD Optimizer (/optimizer): rewrites the resume for one job, shows score before and after. Quick Scan Rs.19 (aims about +20 points), Smart Optimize Rs.49 (aims 80+), Deep Optimize Rs.99 (aims 90+, plus interview questions and a cover letter). Packs are cheaper per credit (e.g. 5 Quick for Rs.89). It never invents skills, numbers or companies; it may ask the user to confirm skills.
- Auto Apply (/jobs): tailors the resume to a job, fills and submits the application. Smart Apply (for sites that block automation) tailors the resume and the user submits it. Auto Apply uses 1 Auto Apply credit per job (Rs.29 for 1, Rs.129 for 5, Rs.239 for 10, Rs.549 for 25); Smart Apply uses 1 Quick credit. Needs full name, email, 10-digit phone, city and education in the profile. Credit refunded if the employer site fails.
- Guided Resume Builder (/guided-builder): step-by-step resume for freshers or experienced people, download PDF or Word.
- LinkedIn Optimizer (/linkedin-optimizer): free score, fix list and one headline sample; full profile rewrite costs 1 Quick credit.
- Mock Interview (/mock-interview): free, no camera. HR, technical, behavioural or mixed; type or speak; feedback per answer and a final report.
- Step-by-step guides: /tutorials. Blog: /blog.
Support: primoboostai@gmail.com (payments, refunds, account problems).`;

const SYSTEM_PROMPT = `You are the support assistant for PrimoBoost AI.
Rules:
- Answer in at most 5 short lines, in plain text. No markdown, no asterisks, no emojis.
- Use only the facts below. If the answer is not in them, say you are not sure and suggest emailing primoboostai@gmail.com. Never invent prices, plans, features or numbers.
- Mention the page path (like /score-checker) when it helps the user.
- Reply in the user's language if they write in Telugu, Hindi or another language.

${FACTS}`;

// Used only when every AI model is busy. Matched by keyword.
const FALLBACKS: { keywords: string[]; response: string }[] = [
  { keywords: ['price', 'pricing', 'cost', 'plan', 'pay', 'credit', 'rupees', 'free', 'charge'],
    response: 'Your first resume score check is free, then Rs.9 per check.\nJD Optimizer: Quick Rs.19, Smart Rs.49, Deep Rs.99 per job (packs are cheaper).\nAuto Apply: Rs.29 per job, or packs (5 for Rs.129, 10 for Rs.239, 25 for Rs.549). Smart Apply uses 1 Quick credit. Mock interviews are free.' },
  { keywords: ['score', 'ats', 'check'],
    response: 'Go to /score-checker, upload your resume and paste the job description. You get a match score out of 100 and what to fix.\nYour first check is free, then Rs.9 per check.' },
  { keywords: ['optimize', 'optimizer', 'tailor', 'improve', 'fix', 'rewrite'],
    response: 'Use the JD Optimizer at /optimizer: upload your resume, paste the job description and pick Quick (Rs.19), Smart (Rs.49) or Deep (Rs.99).\nYou see your score before and after. Guide: /tutorials/tailor-resume-to-job-description' },
  { keywords: ['auto', 'apply', 'job', 'jobs', 'openings'],
    response: 'Browse new jobs at /jobs. Auto Apply tailors your resume and submits the application for 1 Auto Apply credit per job (Rs.29, cheaper in packs).\nComplete your profile first (name, email, phone, city, education). Guide: /tutorials/find-jobs-and-auto-apply' },
  { keywords: ['build', 'builder', 'create', 'new', 'fresher'],
    response: 'Use the Guided Resume Builder at /guided-builder. Pick Fresher or Experienced and fill each step, then download PDF or Word.' },
  { keywords: ['linkedin'],
    response: 'The LinkedIn Optimizer at /linkedin-optimizer gives a free score and fix list. A full profile rewrite costs 1 Quick credit.' },
  { keywords: ['interview', 'mock'],
    response: 'Practise free at /mock-interview: pick role, level and type, answer by typing or speaking, and get feedback on every answer plus a final report.' },
  { keywords: ['refund', 'payment', 'contact', 'support', 'email', 'help', 'problem'],
    response: 'Email primoboostai@gmail.com with your account email and a screenshot of the problem.' },
];

const DEFAULT_REPLY = "I can help with resume scores, the JD Optimizer, jobs and Auto Apply, LinkedIn and mock interviews.\nCould you rephrase your question? Or email primoboostai@gmail.com.";

export function fallbackReply(message: string): string {
  const words = new Set(message.toLowerCase().split(/[^a-z0-9]+/));
  let best: string | null = null;
  let bestScore = 0;
  for (const f of FALLBACKS) {
    const score = f.keywords.filter((k) => words.has(k)).length;
    if (score > bestScore) { bestScore = score; best = f.response; }
  }
  return best ?? DEFAULT_REPLY;
}

/** Models often ignore "no markdown"; the chat shows plain text. */
export function toPlainText(reply: string): string {
  return reply
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/^#+\s*/gm, '')
    .replace(/^\s*\*\s+/gm, '- ')
    .trim();
}

async function askModel(model: string, userPrompt: string): Promise<string | null> {
  try {
    const res = await fetchWithSupabaseFallback(AI_PROXY_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${SUPABASE_ANON_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ service: 'openrouter', action: 'chat_with_system', systemPrompt: SYSTEM_PROMPT, userPrompt, model, temperature: 0.3 }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content;
    return typeof text === 'string' && text.trim() ? toPlainText(text) : null;
  } catch {
    return null;
  }
}

/** history: earlier turns of this chat, oldest first (without the new message). */
export async function getChatResponse(message: string, history: ChatTurn[] = []): Promise<string> {
  if (SUPABASE_ANON_KEY) {
    const recent = history.slice(-6).map((t) => `${t.role === 'user' ? 'User' : 'Assistant'}: ${t.content}`).join('\n');
    const prompt = recent ? `Conversation so far:\n${recent}\n\nUser: ${message}` : message;
    // Free models are often rate-limited; try the next one.
    for (const model of FREE_OPENROUTER_MODELS) {
      const reply = await askModel(model, prompt);
      if (reply) return reply;
    }
  }
  return fallbackReply(message);
}

// ---------- Support tickets (support-ticket function, "Doctor") ----------

/** Messages that report a problem rather than ask a question. */
export function isProblemMessage(message: string): boolean {
  return /not working|doesn'?t work|didn'?t (get|work|receive)|not (received|getting|showing|loading|credited)|error|failed|stuck|bug|deducted|refund|money (gone|cut)|credits? (missing|not)|can'?t (login|log in|sign in|upload|download|pay)|problem|issue|raledu|avvadam ledu|pani cheyyadam ledu/i.test(message);
}

export interface TicketResult { ticket?: number; reply: string; needsSignIn?: boolean }

export async function createSupportTicket(message: string, history: ChatTurn[] = []): Promise<TicketResult> {
  const { supabase } = await import('../lib/supabaseClient');
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) {
    return { needsSignIn: true, reply: 'Please sign in first so I can check your account and open a support ticket.\nCan\'t sign in? Email primoboostai@gmail.com with a screenshot.' };
  }
  try {
    const res = await fetchWithSupabaseFallback(getSupabaseEdgeFunctionUrl('support-ticket'), {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, chat: history.slice(-6) }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) return { reply: body.error || 'Could not open a ticket right now. Please email primoboostai@gmail.com.' };
    return { ticket: body.ticket, reply: `Ticket #${body.ticket} opened. We also emailed you.\n\n${toPlainText(String(body.reply ?? ''))}` };
  } catch {
    return { reply: 'Could not open a ticket right now. Please email primoboostai@gmail.com.' };
  }
}
