export const CLAUDE_TIERS: Record<string, { model: string; meteringModel: string }> = {
  'claude-direct/smart': { model: 'claude-sonnet-5-5', meteringModel: 'openai/gpt-6.1-terra' },
  'claude-direct/deep': { model: 'claude-opus-5-5', meteringModel: 'anthropic/claude-sonnet-5.5' },
};

export async function callClaude(
  tier: string, apiKey: string, userPrompt: string, systemPrompt: string | undefined, maxTokens: number,
  fetcher: typeof fetch = fetch,
): Promise<{ status: number; body: Record<string, unknown> }> {
  const res = await fetcher('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': apiKey, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({
      model: CLAUDE_TIERS[tier].model,
      max_tokens: maxTokens,
      ...(systemPrompt ? { system: systemPrompt } : {}),
      messages: [{ role: 'user', content: userPrompt }],
    }),
  });
  const body = await res.json();
  if (!res.ok) return { status: res.status, body: { error: { message: body?.error?.message || 'Claude API request failed' } } };
  const content = Array.isArray(body.content)
    ? body.content.filter((block: { type?: string }) => block.type === 'text').map((block: { text?: string }) => block.text || '').join('')
    : '';
  if (!content) return { status: 502, body: { error: { message: 'Claude returned an empty response' } } };
  return { status: 200, body: { choices: [{ message: { content } }], usage: body.usage } };
}

/** Called only after the proxy authorizes and meters the tier once. */
export async function callClaudeWithFallback(
  tier: string, claudeKey: string, openrouterKey: string, userPrompt: string,
  systemPrompt: string | undefined, maxTokens: number, fetcher: typeof fetch = fetch,
): Promise<{ status: number; body: Record<string, unknown> }> {
  if (claudeKey) {
    try {
      const result = await callClaude(tier, claudeKey, userPrompt, systemPrompt, maxTokens, fetcher);
      if (result.status === 200) return result;
      console.warn('Claude request failed; trying OpenRouter', { tier, status: result.status });
    } catch {
      console.warn('Claude request failed; trying OpenRouter', { tier });
    }
  }
  if (!openrouterKey) return { status: 503, body: { error: 'Claude unavailable and OpenRouter API key not configured' } };
  try {
    const messages = [
      ...(systemPrompt ? [{ role: 'system', content: systemPrompt }] : []),
      { role: 'user', content: userPrompt },
    ];
    const res = await fetcher('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${openrouterKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: CLAUDE_TIERS[tier].meteringModel, messages, max_tokens: maxTokens, reasoning: { effort: 'low' } }),
    });
    const body = await res.json();
    return { status: res.status, body };
  } catch {
    return { status: 502, body: { error: 'Claude and OpenRouter requests failed' } };
  }
}
