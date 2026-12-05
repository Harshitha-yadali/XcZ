import { describe, expect, it, vi } from 'vitest';
import { callClaude, callClaudeWithFallback, CLAUDE_TIERS } from '../../supabase/functions/ai-proxy/claude';

describe('direct Claude resume requests', () => {
  it('maps Smart and Deep to Claude and preserves their credit metering', () => {
    expect(Object.values(CLAUDE_TIERS).map(tier => tier.model)).toEqual(['claude-sonnet-5-5', 'claude-opus-5-5']);
    expect(Object.values(CLAUDE_TIERS).map(tier => tier.meteringModel)).toEqual(['openai/gpt-6.1-terra', 'anthropic/claude-sonnet-5.5']);
  });

  it('sends a Messages API request and adapts its text response', async () => {
    const fetcher = vi.fn(async () => new Response(JSON.stringify({ content: [{ type: 'text', text: 'resume' }], usage: { input_tokens: 12 } }), { status: 200 }));
    const result = await callClaude('claude-direct/smart', 'test-key', 'user', 'system', 1000, fetcher as typeof fetch);
    const [url, request] = fetcher.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://api.anthropic.com/v1/messages');
    expect(JSON.parse(String(request.body))).toEqual({ model: 'claude-sonnet-5-5', max_tokens: 1000, system: 'system', messages: [{ role: 'user', content: 'user' }] });
    expect(result.body.choices).toEqual([{ message: { content: 'resume' } }]);
  });

  it('falls back to the matching OpenRouter model when Claude fails', async () => {
    const fetcher = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ error: { message: 'Rate limited' } }), { status: 429 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ choices: [{ message: { content: 'fallback' } }] }), { status: 200 }));
    const result = await callClaudeWithFallback('claude-direct/deep', 'test-key', 'router-key', 'user', 'system', 100, fetcher as typeof fetch);
    expect(result.status).toBe(200);
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(fetcher.mock.calls[1][0]).toBe('https://openrouter.ai/api/v1/chat/completions');
    expect(JSON.parse(fetcher.mock.calls[1][1].body).model).toBe('anthropic/claude-sonnet-5.5');
    expect(result.body.choices).toEqual([{ message: { content: 'fallback' } }]);
  });
});
