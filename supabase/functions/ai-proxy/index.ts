import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { type Caller, getCaller } from "../_shared/auth.ts";
import { CLAUDE_TIERS, callClaudeWithFallback } from "./claude.ts";
import { usageCostUsd } from "../_shared/aiCost.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const jsonResponse = (data: any, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const ALLOWED_OPENROUTER_MODELS = new Set([
  ...Object.keys(CLAUDE_TIERS),
  "openai/gpt-6.1-terra",
  "anthropic/claude-sonnet-5.5",
  // Still requested by pages opened before this release.
  "openai/gpt-5.6-terra",
  "google/gemini-3.5-flash-lite",
  "anthropic/claude-opus-4.8",
  "openai/gpt-6-luna",
  "google/gemma-4-31b-it:free",
  "google/gemma-4-26b-a4b-it:free",
  "nvidia/nemotron-3-ultra-550b-a55b:free",
  "cohere/north-mini-code:free",
]);
const configuredDefaultModel = Deno.env.get("OPENROUTER_DEFAULT_MODEL")?.trim() || "";
const DEFAULT_OPENROUTER_MODEL = ALLOWED_OPENROUTER_MODELS.has(configuredDefaultModel)
  ? configuredDefaultModel
  : "google/gemma-4-31b-it:free";
const MODELS_WITH_FIXED_SAMPLING = new Set([
  "openai/gpt-6.1-terra",
  "anthropic/claude-sonnet-5.5",
  "openai/gpt-5.6-terra",
  "openai/gpt-6-luna",
]);
// Models served by ZenMux (OpenAI-compatible) instead of OpenRouter. Empty:
// GPT-6 Luna moved to OpenRouter after the ZenMux pay-as-you-go key started
// answering 403, which silently dropped every Quick Scan to its fallback.
const ZENMUX_MODELS = new Set<string>([]);

// Returns [url, apiKey] for the provider serving this model; apiKey is empty when unset.
const chatEndpointFor = (model: string): [string, string] =>
  ZENMUX_MODELS.has(model)
    ? ["https://zenmux.ai/api/v1/chat/completions", Deno.env.get("ZENMUX_API_KEY") || ""]
    : ["https://openrouter.ai/api/v1/chat/completions", Deno.env.get("OPENROUTER_API_KEY") || ""];

// Experiential Labs serves GPT-6 Luna free: a ":free" model id is never charged
// and answers 429 once the day's free allowance is used. GPT-6 Luna (paid on
// OpenRouter) and the free OpenRouter models, which Luna beats and which are
// often busy, try it first. Any refusal, error or timeout returns null and the
// request goes to its usual provider, so users never see the difference.
// Tried in order; both share one free daily allowance.
const EXPLABS_FREE_MODELS = ["gpt-6-luna:free", "deepseek-v4.1-flash:free"];
const EXPLABS_FIRST = new Set([
  "openai/gpt-6-luna",
  "google/gemma-4-31b-it:free",
  "google/gemma-4-26b-a4b-it:free",
  "nvidia/nemotron-3-ultra-550b-a55b:free",
]);

async function tryExplabsFree(model: string, messages: unknown[], maxTokens: number): Promise<any | null> {
  const key = Deno.env.get("EXPLABS_API_KEY");
  if (!key || !EXPLABS_FIRST.has(model)) return null;
  const started = Date.now();
  for (const freeModel of EXPLABS_FREE_MODELS) {
    // A slow first try already cost the user's wait; go straight to the usual provider.
    if (Date.now() - started > 30_000) break;
    try {
      const res = await fetch("https://api.experientiallabs.ai/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        // Model, messages and a length cap only: sampling settings make some routes refuse.
        body: JSON.stringify({ model: freeModel, messages, max_tokens: maxTokens }),
        signal: AbortSignal.timeout(60_000),
      });
      if (!res.ok) {
        console.warn("explabs_fallback", JSON.stringify({ model, freeModel, status: res.status }));
        continue;
      }
      const body = await res.json();
      if (body?.choices?.[0]?.message?.content) return body;
    } catch (error) {
      console.warn("explabs_fallback", JSON.stringify({ model, freeModel, error: String(error) }));
    }
  }
  return null;
}

const resolveAllowedModel = (requestedModel: unknown): string | null => {
  const model = typeof requestedModel === "string" && requestedModel.trim()
    ? requestedModel.trim()
    : DEFAULT_OPENROUTER_MODEL;
  return ALLOWED_OPENROUTER_MODELS.has(model) ? model : null;
};

// Hidden reasoning counts against max_tokens; keep it short so the JSON is not
// cut off and the cost of an order stays predictable.
const LOW_REASONING_MODELS = new Set([
  "openai/gpt-6.1-terra",
  "anthropic/claude-sonnet-5.5",
  // Free, but thinks before answering: unbounded it used a guest's whole budget and replied empty.
  "nvidia/nemotron-3-ultra-550b-a55b:free",
]);
const withReasoning = (model: string) =>
  LOW_REASONING_MODELS.has(model) ? { reasoning: { effort: "low" } } : {};

const usageDb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

// Saves each paid call's cost to ai_usage for the finance/CEO crews. A failed
// save is logged and ignored: it must never break the user's request.
const logUsage = async (model: string, caller: Caller, body: any) => {
  const usage = body?.usage;
  if (!model.endsWith(":free") && usage) {
    console.info("ai_usage", JSON.stringify({ model, user: caller.user?.id ?? null, ...usage }));
    const { error } = await usageDb.from("ai_usage").insert({
      user_id: caller.user?.id ?? null,
      model,
      input_tokens: usage.input_tokens ?? usage.prompt_tokens ?? null,
      output_tokens: usage.output_tokens ?? usage.completion_tokens ?? null,
      cost_usd: usageCostUsd(model, usage),
    });
    if (error) console.warn("ai_usage_save_failed", error.message);
  }
  return body;
};

const MAX_OUTPUT_TOKENS = 8000;
const GUEST_MAX_OUTPUT_TOKENS = 500;
// Free models cost nothing, so guests may get a full JSON answer from them.
const GUEST_FREE_MODEL_MAX_OUTPUT_TOKENS = 1500;

// GitHub names are [A-Za-z0-9._-]; anything else (e.g. "../user/repos") would
// let callers walk the API path with our token.
const GITHUB_NAME = /^(?!\.+$)[A-Za-z0-9._-]{1,100}$/;

const withSupportedSampling = (model: string, temperature: number) =>
  MODELS_WITH_FIXED_SAMPLING.has(model) ? {} : { temperature };

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  // Logged-out visitors (homepage chatbot) may use free models only.
  const caller = await getCaller(req);
  const isGuest = !caller.user;

  try {
    const { service, action, ...params } = await req.json();

    switch (service) {
      case "openrouter":
        return await handleOpenRouter(action, params, caller);
      case "github":
        if (isGuest) return jsonResponse({ error: "Sign in required." }, 401);
        return await handleGitHub(action, params);
      default:
        return jsonResponse({ error: `Unknown service: ${service}` }, 400);
    }
  } catch (error: any) {
    console.error("AI Proxy Error:", error);
    return jsonResponse({ error: error.message || "Internal server error" }, 500);
  }
});

// Free models are open. A paid model must be covered by the caller's credits;
// the browser cannot be trusted to have reserved them.
async function denyUnpaidModel(model: string, caller: Caller): Promise<Response | null> {
  if (model.endsWith(":free") || caller.isAdmin) return null;
  if (!caller.user) return jsonResponse({ error: "Sign in required for this model." }, 401);

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data, error } = await admin.rpc("claim_paid_ai_call", { p_user_id: caller.user.id, p_model: CLAUDE_TIERS[model]?.meteringModel || model });
  if (error) {
    console.error("claim_paid_ai_call failed:", error);
    return jsonResponse({ error: "Usage could not be checked. Please try again." }, 503);
  }
  if (data === "ok") return null;
  // The client retries a 429 on the free models.
  if (data === "daily_limit") return jsonResponse({ error: "Daily AI limit reached." }, 429);
  return jsonResponse({ error: "This model needs an optimization credit." }, 402);
}

async function handleOpenRouter(action: string, params: any, caller: Caller) {
  const isGuest = !caller.user;
  const outputCap = (model: string) => !isGuest
    ? MAX_OUTPUT_TOKENS
    : model.endsWith(":free") ? GUEST_FREE_MODEL_MAX_OUTPUT_TOKENS : GUEST_MAX_OUTPUT_TOKENS;

  switch (action) {
    case "chat": {
      const { prompt, temperature = 0.3, maxTokens = 4000 } = params;
      const model = resolveAllowedModel(params.model);
      if (!model) return jsonResponse({ error: "Requested model is not in the approved model allowlist" }, 400);
      if (CLAUDE_TIERS[model]) {
        const unpaid = await denyUnpaidModel(model, caller);
        if (unpaid) return unpaid;
        const cap = Math.min(Math.max(1, Number(maxTokens) || 4000), outputCap(model));
        const result = await callClaudeWithFallback(model, Deno.env.get("ANTHROPIC_API_KEY") || "", Deno.env.get("OPENROUTER_API_KEY") || "", prompt, undefined, cap);
        return jsonResponse(await logUsage(model, caller, result.body), result.status);
      }
      const [url, apiKey] = chatEndpointFor(model);
      if (!apiKey) return jsonResponse({ error: `API key not configured for ${model}` }, 500);
      const unpaid = await denyUnpaidModel(model, caller);
      if (unpaid) return unpaid;
      const messages = [{ role: "user", content: prompt }];
      const cap = Math.min(Math.max(1, Number(maxTokens) || 4000), outputCap(model));
      const free = await tryExplabsFree(model, messages, cap);
      if (free) return jsonResponse(free);
      const res = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          messages,
          ...withSupportedSampling(model, temperature),
          ...withReasoning(model),
          max_tokens: cap,
        }),
      });
      return jsonResponse(await logUsage(model, caller, await res.json()), res.status);
    }

    case "chat_with_system": {
      const { systemPrompt, userPrompt, temperature = 0.3 } = params;
      const model = resolveAllowedModel(params.model);
      if (!model) return jsonResponse({ error: "Requested model is not in the approved model allowlist" }, 400);
      if (CLAUDE_TIERS[model]) {
        const unpaid = await denyUnpaidModel(model, caller);
        if (unpaid) return unpaid;
        const result = await callClaudeWithFallback(model, Deno.env.get("ANTHROPIC_API_KEY") || "", Deno.env.get("OPENROUTER_API_KEY") || "", userPrompt, systemPrompt, outputCap(model));
        return jsonResponse(await logUsage(model, caller, result.body), result.status);
      }
      const [url, apiKey] = chatEndpointFor(model);
      if (!apiKey) return jsonResponse({ error: `API key not configured for ${model}` }, 500);
      const unpaid = await denyUnpaidModel(model, caller);
      if (unpaid) return unpaid;
      const messages = [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ];
      const free = await tryExplabsFree(model, messages, outputCap(model));
      if (free) return jsonResponse(free);
      const res = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          messages,
          ...withSupportedSampling(model, temperature),
          ...withReasoning(model),
          max_tokens: outputCap(model),
        }),
      });
      return jsonResponse(await logUsage(model, caller, await res.json()), res.status);
    }

    default:
      return jsonResponse({ error: `Unknown OpenRouter action: ${action}` }, 400);
  }
}

async function handleGitHub(action: string, params: any) {
  const API_TOKEN = Deno.env.get("GITHUB_API_TOKEN");
  if (!API_TOKEN) return jsonResponse({ error: "GITHUB_API_TOKEN not configured" }, 500);

  const headers = {
    Authorization: `Bearer ${API_TOKEN}`,
    "User-Agent": "PrimoBoostAI",
    Accept: "application/vnd.github.v3+json",
  };

  for (const key of ["username", "owner", "repo"] as const) {
    if (params[key] !== undefined && !GITHUB_NAME.test(String(params[key]))) {
      return jsonResponse({ error: `Invalid GitHub ${key}` }, 400);
    }
  }

  switch (action) {
    case "user": {
      const res = await fetch(`https://api.github.com/users/${params.username}`, { headers });
      return jsonResponse(await res.json(), res.status);
    }

    case "repo": {
      const res = await fetch(`https://api.github.com/repos/${params.owner}/${params.repo}`, { headers });
      return jsonResponse(await res.json(), res.status);
    }

    case "commits": {
      const res = await fetch(`https://api.github.com/repos/${params.owner}/${params.repo}/commits`, { headers });
      return jsonResponse(await res.json(), res.status);
    }

    case "search_repos": {
      const { query, sort = "stars", order = "desc", perPage = 10 } = params;
      const qs = new URLSearchParams({ q: String(query ?? ""), sort: String(sort), order: String(order), per_page: String(Math.min(Number(perPage) || 10, 50)) });
      const url = `https://api.github.com/search/repositories?${qs}`;
      const res = await fetch(url, { headers });
      return jsonResponse(await res.json(), res.status);
    }

    default:
      return jsonResponse({ error: `Unknown GitHub action: ${action}` }, 400);
  }
}
