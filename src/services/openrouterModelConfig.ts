export const GEMMA_4_31B_FREE_MODEL = 'google/gemma-4-31b-it:free';
export const GEMMA_4_26B_FREE_MODEL = 'google/gemma-4-26b-a4b-it:free';
export const NEMOTRON_3_ULTRA_FREE_MODEL = 'nvidia/nemotron-3-ultra-550b-a55b:free';
export const GPT_6_1_TERRA_MODEL = 'openai/gpt-6.1-terra';
export const GEMINI_3_5_FLASH_LITE_MODEL = 'google/gemini-3.5-flash-lite';
export const CLAUDE_SONNET_5_5_MODEL = 'anthropic/claude-sonnet-5.5';
// Served by ZenMux, not OpenRouter; ai-proxy routes it.
export const GPT_6_LUNA_MODEL = 'openai/gpt-6-luna';

// Keep fallback traffic on explicit free models. Do not use openrouter/free:
// its random routing makes model quality and activity logs vary.
export const FREE_OPENROUTER_MODELS = [
  GEMMA_4_31B_FREE_MODEL,
  GEMMA_4_26B_FREE_MODEL,
  NEMOTRON_3_ULTRA_FREE_MODEL,
] as const;

export const ALLOWED_OPENROUTER_MODELS = [
  GPT_6_1_TERRA_MODEL,
  GEMINI_3_5_FLASH_LITE_MODEL,
  CLAUDE_SONNET_5_5_MODEL,
  GPT_6_LUNA_MODEL,
  ...FREE_OPENROUTER_MODELS,
] as const;

export const DEFAULT_OPENROUTER_MODEL = GEMMA_4_31B_FREE_MODEL;
export const PINNED_RESUME_PARSER_MODEL = GEMMA_4_31B_FREE_MODEL;
// When every free model is busy or answers badly. Paid: ai-proxy allows signed-in
// users a fixed number of these calls a day.
export const RESUME_PARSER_ESCALATION_MODEL = GEMINI_3_5_FLASH_LITE_MODEL;
export const QUICK_OPTIMIZATION_MODEL = GPT_6_LUNA_MODEL;
export const SMART_OPTIMIZATION_MODEL = 'claude-direct/smart';
export const DEEP_OPTIMIZATION_MODEL = 'claude-direct/deep';
// Skill sorting and other side jobs: the cheapest model is enough.
export const SIDE_JOB_MODEL = GPT_6_LUNA_MODEL;

const MODEL_FALLBACK_POOL = FREE_OPENROUTER_MODELS;
const ALLOWED_MODEL_SET = new Set<string>([...ALLOWED_OPENROUTER_MODELS, QUICK_OPTIMIZATION_MODEL, SMART_OPTIMIZATION_MODEL, DEEP_OPTIMIZATION_MODEL]);

const RATE_LIMIT_ERROR_PATTERNS = [
  '429',
  'rate limit',
  'rate-limit',
  'temporarily rate-limited',
  'too many requests',
  'provider returned error',
] as const;

const MODEL_UNAVAILABLE_ERROR_PATTERNS = [
  'no endpoints found',
  'model not found',
  'not a valid model',
  'unknown model',
  'no providers available',
] as const;

const normalizeModelId = (model?: string) => model?.trim() || '';

const TIER_MODELS = new Set<string>([QUICK_OPTIMIZATION_MODEL, SMART_OPTIMIZATION_MODEL, DEEP_OPTIMIZATION_MODEL]);
const FIXED_SAMPLING_MODELS = new Set<string>([GPT_6_LUNA_MODEL, GPT_6_1_TERRA_MODEL, CLAUDE_SONNET_5_5_MODEL, QUICK_OPTIMIZATION_MODEL, SMART_OPTIMIZATION_MODEL, DEEP_OPTIMIZATION_MODEL]);

export const supportsCustomSamplingParameters = (model?: string) =>
  !FIXED_SAMPLING_MODELS.has(normalizeModelId(model));

export const getOpenRouterTemperature = (
  model: string | undefined,
  requestedTemperature: number | undefined,
  fallbackTemperature = 0.3,
) => supportsCustomSamplingParameters(model)
  ? requestedTemperature ?? fallbackTemperature
  : undefined;

const dedupeModels = (models: readonly string[]) =>
  Array.from(new Set(models.map(normalizeModelId).filter(Boolean)));

const getErrorMessage = (error: unknown) =>
  error instanceof Error ? error.message.toLowerCase() : '';

export const OPENROUTER_MODEL_FALLBACKS = dedupeModels(MODEL_FALLBACK_POOL);

export const isRateLimitLikeOpenRouterError = (error: unknown) => {
  const message = getErrorMessage(error);
  return RATE_LIMIT_ERROR_PATTERNS.some((pattern) => message.includes(pattern));
};

export const isUnavailableOpenRouterModelError = (error: unknown) => {
  const message = getErrorMessage(error);

  if (MODEL_UNAVAILABLE_ERROR_PATTERNS.some((pattern) => message.includes(pattern))) {
    return true;
  }

  return message.includes('404') && (message.includes('model') || message.includes('endpoint'));
};

export const getOpenRouterModelsToTry = (requestedModel?: string) => {
  const normalizedRequestedModel = normalizeModelId(requestedModel);
  if (!normalizedRequestedModel || !ALLOWED_MODEL_SET.has(normalizedRequestedModel)) {
    return [...OPENROUTER_MODEL_FALLBACKS];
  }
  // A paid rewrite is never quietly replaced by a free model: it fails and is refunded.
  if (TIER_MODELS.has(normalizedRequestedModel)) return [normalizedRequestedModel];

  return dedupeModels([normalizedRequestedModel, ...OPENROUTER_MODEL_FALLBACKS]);
};

export const shouldRetryWithNextOpenRouterModel = (
  error: unknown,
  currentIndex: number,
  modelsToTry: readonly string[],
) =>
  currentIndex < modelsToTry.length - 1 &&
  (isRateLimitLikeOpenRouterError(error) || isUnavailableOpenRouterModelError(error));
