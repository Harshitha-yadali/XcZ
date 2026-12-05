// Dollar cost of one AI call, saved to ai_usage so the finance and CEO crews
// can see what each order really costs. OpenRouter reports its own cost;
// direct Claude calls are priced from tokens (USD per million tokens).
const PRICE_PER_M: Record<string, [number, number]> = {
  'claude-direct/smart': [2, 10], // Claude Sonnet 5.5
  'claude-direct/deep': [4, 20], // Claude Opus 5.5
};

export function usageCostUsd(model: string, usage: Record<string, unknown> | undefined): number | null {
  if (!usage) return null;
  if (typeof usage.cost === 'number') return usage.cost;
  const price = PRICE_PER_M[model];
  const input = Number(usage.input_tokens ?? usage.prompt_tokens);
  const output = Number(usage.output_tokens ?? usage.completion_tokens);
  if (!price || !Number.isFinite(input) || !Number.isFinite(output)) return null;
  return (input * price[0] + output * price[1]) / 1_000_000;
}
