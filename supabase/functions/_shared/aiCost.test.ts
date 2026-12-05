import { describe, expect, it } from 'vitest';
import { usageCostUsd } from './aiCost';

describe('usageCostUsd', () => {
  it('prices direct Claude calls from tokens', () => {
    expect(usageCostUsd('claude-direct/smart', { input_tokens: 10_000, output_tokens: 2_000 })).toBeCloseTo(0.04);
    expect(usageCostUsd('claude-direct/deep', { input_tokens: 10_000, output_tokens: 2_000 })).toBeCloseTo(0.08);
  });

  it('uses the cost OpenRouter reports, including a Claude fallback', () => {
    expect(usageCostUsd('claude-direct/smart', { prompt_tokens: 5, completion_tokens: 5, cost: 0.0123 })).toBe(0.0123);
    expect(usageCostUsd('openai/gpt-6-luna', { prompt_tokens: 100, completion_tokens: 50, cost: 0.001 })).toBe(0.001);
  });

  it('unknown price or no usage is null, never a guess', () => {
    expect(usageCostUsd('openai/gpt-6-luna', { prompt_tokens: 100, completion_tokens: 50 })).toBeNull();
    expect(usageCostUsd('claude-direct/smart', undefined)).toBeNull();
  });
});
