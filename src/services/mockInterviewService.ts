import { openrouter } from './aiProxyService';
import { supabase } from '../lib/supabaseClient';
import {
  buildQuestionPlan, mergeAiQuestions, parseFeedback, extractJson, aggregateScores,
  type InterviewSetup, type PlannedQuestion, type AnswerFeedback, type QuestionResult,
} from '../utils/mockInterview';

const levelText = (s: InterviewSetup) =>
  s.level === 'fresher'
    ? 'a fresher (final-year student or recent graduate in India, little or no full-time work experience)'
    : 'an experienced professional';

const contextBlock = (s: InterviewSetup) =>
  s.context.trim() ? `\nCANDIDATE-PROVIDED RESUME / JOB DESCRIPTION (may be partial):\n"""${s.context.trim().slice(0, 4000)}"""\n` : '';

// No client maxTokens cap: the free pool includes a reasoning model that returns empty content when capped low.
// Note: ai-proxy caps signed-out users at 500 output tokens, so prompts ask for compact JSON.
/** AI-tailored questions; always resolves (falls back to the static bank). */
export async function generateQuestions(setup: InterviewSetup): Promise<{ questions: PlannedQuestion[]; source: 'ai' | 'mixed' | 'fallback' }> {
  const plan = buildQuestionPlan(setup, Math.floor(Math.random() * 6));
  const prompt = `You are an interviewer at ${setup.company.trim() || 'a company in India'} hiring for the role "${setup.role}".
The candidate is ${levelText(setup)}.
${contextBlock(setup)}
Write exactly ${plan.length} interview questions, one for each slot below, in this order:
${plan.map((q, i) => `${i + 1}. ${q.kind}${q.kind === 'intro' ? ' (tell me about yourself style opener)' : ''}`).join('\n')}

Rules:
- technical = role-specific knowledge a ${setup.level} ${setup.role} is expected to know; behavioral = "tell me about a time..." questions; hr = motivation, fit, strengths, career goals.
${setup.level === 'fresher' ? '- The candidate is a fresher: NEVER ask about their "current role", "current company", "team you manage" or years of experience. Ask about college projects, internships, coursework and hackathons instead.\n' : ''}- If a resume/JD is given, tailor some questions to it. Only say "you mentioned" / "you listed" / "in your project" about things written word-for-word in it, and name them exactly as written (same project name and technologies). Never invent projects, courses, technologies, internships or companies.
- If no resume/JD is given, do not claim the candidate said or listed anything.
- One clear question per slot, no numbering inside the text, no answers.
Return ONLY JSON: {"questions":[{"text":"..."}]}`;
  try {
    const raw = await openrouter.chat(prompt, { temperature: 0.7 });
    const { questions, aiCount } = mergeAiQuestions(raw, plan);
    return { questions, source: aiCount === plan.length ? 'ai' : aiCount > 0 ? 'mixed' : 'fallback' };
  } catch (err) {
    console.warn('Practice interview: question generation failed, using question bank', err);
    return { questions: plan, source: 'fallback' };
  }
}

/** Evaluate one answer. Throws when the AI is unreachable or replies with unusable JSON — never invents feedback. */
export async function evaluateAnswer(setup: InterviewSetup, question: PlannedQuestion, answer: string, isFollowUp = false): Promise<AnswerFeedback> {
  const behavioral = question.kind === 'behavioral';
  const prompt = `You are a fair, encouraging interview coach for Indian job seekers. Evaluate ONE answer from a practice interview.

Role: ${setup.role}${setup.company.trim() ? ` at ${setup.company.trim()}` : ''}
Candidate: ${levelText(setup)}
Question type: ${question.kind}${isFollowUp ? ' (follow-up question)' : ''}
QUESTION: ${question.text}
CANDIDATE'S ANSWER (verbatim, may be a speech transcript):
"""${answer.slice(0, 6000)}"""

STRICT GROUNDING RULES:
- Judge ONLY what is actually written in the answer above. Do not praise or criticise anything the candidate did not say.
- Every strength must point to something present in the answer. If nothing is good, return an empty strengths list.
- Never invent numbers, metrics, company names, projects or experience. Do not assume a resume.
- Very short, vague, or off-topic answers must score low (1-3). Do not be generous.
- Ignore minor speech-to-text errors and Indian English phrasing; judge content and structure.
- ${setup.level === 'fresher' ? 'Expect fresher-level depth (projects, coursework, internships), not industry experience.' : 'Expect professional depth with concrete experience.'}
- Be brief (signed-out users get a short reply budget): at most 3 strengths and 3 improvements, each under 20 words.
- betterAnswerExample: a short model answer (50-90 words) that shows the structure. Use placeholders like [your project] or [X%] instead of made-up facts.
- followUpQuestion: one natural probing follow-up an interviewer would ask based on what they said, or null if not useful.

Score 1-10: 9-10 excellent, 7-8 good, 5-6 average with gaps, 3-4 weak, 1-2 no real answer.
Also score categories 1-10: communication (clarity, grammar, conciseness), structure (logical order${behavioral ? ', STAR' : ''}), relevance (technical depth / answers the question), confidence (direct, no excessive hedging).

Return ONLY JSON:
{"score":n,"strengths":["..."],"improvements":["..."],${behavioral ? '"starCheck":{"situation":bool,"task":bool,"action":bool,"result":bool,"note":"one sentence"},' : ''}"betterAnswerExample":"...","followUpQuestion":"..." or null,"categories":{"communication":n,"structure":n,"relevance":n,"confidence":n}}`;

  let lastRaw = '';
  for (let attempt = 0; attempt < 2; attempt += 1) {
    lastRaw = await openrouter.chat(prompt, { temperature: 0.2 });
    const parsed = parseFeedback(lastRaw, question.kind, answer);
    if (parsed) return parsed;
  }
  console.warn('Practice interview: unusable feedback JSON', lastRaw.slice(0, 300));
  throw new Error('The AI reply could not be read.');
}

export interface InterviewSummary {
  summary: string;
  practice: string[];
}

/** Short overall summary grounded in the per-answer feedback. Throws on failure. */
export async function summarizeInterview(setup: InterviewSetup, questions: PlannedQuestion[], results: (QuestionResult | null)[]): Promise<InterviewSummary> {
  const lines = questions.map((q, i) => {
    const r = results[i];
    if (!r || r.skipped || !r.feedback) return `Q${i + 1} (${q.kind}): skipped`;
    return `Q${i + 1} (${q.kind}) score ${r.feedback.score}/10. Strengths: ${r.feedback.strengths.join('; ') || 'none'}. Improvements: ${r.feedback.improvements.join('; ')}`;
  });
  const prompt = `You are an interview coach. Based ONLY on this per-question feedback from a practice interview for "${setup.role}" (${setup.level}), write a summary.
${lines.join('\n')}

Do not mention anything not supported by the feedback above. No invented numbers.
Return ONLY JSON: {"summary":"2-3 sentences, second person","practice":["top 3 specific things to practise next"]}`;
  const raw = await openrouter.chat(prompt, { temperature: 0.3 });
  const obj = extractJson(raw) as { summary?: unknown; practice?: unknown } | null;
  const practice = Array.isArray(obj?.practice) ? obj!.practice.filter((p): p is string => typeof p === 'string' && p.trim() !== '').slice(0, 3) : [];
  if (!obj || typeof obj.summary !== 'string' || !obj.summary.trim() || practice.length === 0) throw new Error('The AI summary could not be read.');
  return { summary: obj.summary.trim(), practice };
}

/** Best-effort save for signed-in users into the existing realistic_interview_* tables. */
export async function saveInterviewToAccount(userId: string, setup: InterviewSetup, questions: PlannedQuestion[], results: (QuestionResult | null)[], startedAt: number): Promise<void> {
  const seconds = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
  const { data, error } = await supabase
    .from('realistic_interview_sessions')
    .insert({
      user_id: userId,
      session_type: setup.company.trim() ? 'company-based' : 'general',
      interview_category: setup.type,
      company_name: setup.company.trim() || null,
      target_role: setup.role,
      duration_minutes: Math.max(1, Math.round(seconds / 60)),
      actual_duration_seconds: seconds,
      status: 'completed',
      overall_score: aggregateScores(results, questions.length).overall,
      completed_at: new Date().toISOString(),
    })
    .select('id')
    .single();
  if (error || !data) throw error ?? new Error('Session not saved');
  const rows = questions.map((q, i) => ({
    session_id: data.id,
    question_number: i + 1,
    question_type: q.kind,
    question_text: q.text,
    answer_text: results[i]?.answer || null,
    time_spent_seconds: results[i]?.timeSpentSeconds ?? 0,
    quality_score: results[i]?.feedback?.score ?? null,
  }));
  const { error: rErr } = await supabase.from('realistic_interview_responses').insert(rows);
  if (rErr) throw rErr;
}
