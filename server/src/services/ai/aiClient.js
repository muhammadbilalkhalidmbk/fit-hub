import { aiConfig } from '../../config/ai.js';
import { AIUsageLog } from '../../models/AIUsageLog.js';
import { ApiError } from '../../utils/ApiError.js';
import { PROVIDERS } from './providers.js';
import { createLogger } from '../../utils/logger.js';

const log = createLogger('ai');

/**
 * Central AI gateway used by every AI feature.
 *
 * - Tries providers in priority order (Gemini -> Groq -> OpenRouter) and each
 *   provider's configured models in order.
 * - Per-call timeout, limited retries with backoff, and immediate fallback on 429.
 * - Circuit breaker: after N consecutive failures a provider is skipped for a cooldown.
 * - Image requests only go to vision models.
 * - Every call is logged to AIUsageLog (usage tracking + health history).
 */

const health = new Map(
  PROVIDERS.map((p) => [p.name, { consecutiveFailures: 0, openUntil: 0, successes: 0, failures: 0, lastError: '', lastErrorAt: null, lastSuccessAt: null, totalLatencyMs: 0 }]),
);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

function isCircuitOpen(name) {
  return health.get(name).openUntil > Date.now();
}

function recordSuccess(name, latencyMs) {
  const h = health.get(name);
  Object.assign(h, { consecutiveFailures: 0, openUntil: 0, lastSuccessAt: new Date() });
  h.successes += 1;
  h.totalLatencyMs += latencyMs;
}

function recordFailure(name, error) {
  const h = health.get(name);
  h.failures += 1;
  h.consecutiveFailures += 1;
  h.lastError = error.message;
  h.lastErrorAt = new Date();
  if (h.consecutiveFailures >= aiConfig.circuitBreaker.failureThreshold) {
    h.openUntil = Date.now() + aiConfig.circuitBreaker.cooldownMs;
    log.warn(`circuit opened for ${name} for ${aiConfig.circuitBreaker.cooldownMs / 1000}s: ${error.message}`);
  }
}

function logUsage(entry) {
  AIUsageLog.create(entry).catch((err) => log.error('usage log failed', err));
}

/** OpenRouter spending guard: a hard daily cap on requests. */
async function withinOpenRouterBudget() {
  const used = await AIUsageLog.countDocuments({ provider: 'openrouter', createdAt: { $gte: startOfToday() } });
  return used < aiConfig.providers.openrouter.dailyRequestLimit;
}

/**
 * Sends a prompt to the first healthy provider that can handle it.
 * @returns {Promise<{ text: string, provider: string, model: string }>}
 */
export async function generate({ task, userId = null, system, messages, images = [], json = false, maxTokens = 1500, temperature = 0.6, timeoutMs = aiConfig.timeoutMs }) {
  const kind = images.length ? 'vision' : 'text';
  const attempts = [];

  for (const provider of PROVIDERS) {
    if (!provider.isEnabled() || isCircuitOpen(provider.name)) continue;
    if (provider.name === 'openrouter' && !(await withinOpenRouterBudget())) continue;

    for (const model of provider.models(kind)) {
      for (let attempt = 0; attempt <= aiConfig.maxRetries; attempt += 1) {
        const started = Date.now();
        try {
          const result = await provider.call({
            model,
            system,
            messages,
            images,
            json,
            maxTokens,
            temperature,
            signal: AbortSignal.timeout(timeoutMs),
          });
          const latencyMs = Date.now() - started;
          recordSuccess(provider.name, latencyMs);
          logUsage({ user: userId, task, provider: provider.name, model, success: true, latencyMs, inputTokens: result.inputTokens, outputTokens: result.outputTokens });
          return { text: result.text, provider: provider.name, model };
        } catch (error) {
          const latencyMs = Date.now() - started;
          recordFailure(provider.name, error);
          logUsage({ user: userId, task, provider: provider.name, model, success: false, latencyMs, error: error.message.slice(0, 300) });
          attempts.push(`${provider.name}/${model}: ${error.message}`);

          // Non-retryable (bad key, bad request) or rate limited: move on straight away.
          if (!error.retryable || error.status === 429 || attempt === aiConfig.maxRetries) break;
          await sleep(600 * 2 ** attempt);
        }
      }
      if (isCircuitOpen(provider.name)) break; // provider is down; skip its other models
    }
  }

  log.error(`all providers failed for task "${task}":\n  ${attempts.join('\n  ') || 'no provider is configured/available'}`);
  throw new ApiError(503, 'The AI coach is temporarily unavailable. Please try again in a minute.');
}

/** Extracts the first JSON object/array from a model reply (handles ```json fences and chatter). */
export function parseJSON(text) {
  const cleaned = text.replace(/```(?:json)?/gi, '').trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.search(/[[{]/);
    const end = Math.max(cleaned.lastIndexOf('}'), cleaned.lastIndexOf(']'));
    if (start === -1 || end <= start) throw new Error('No JSON found');
    return JSON.parse(cleaned.slice(start, end + 1));
  }
}

/** Like `generate`, but returns parsed JSON. Asks once more if the reply isn't valid JSON. */
export async function generateJSON(options) {
  const first = await generate({ ...options, json: true });
  try {
    return { data: parseJSON(first.text), provider: first.provider };
  } catch {
    const retry = await generate({
      ...options,
      json: true,
      messages: [...options.messages, { role: 'assistant', content: first.text }, { role: 'user', content: 'That was not valid JSON. Reply again with ONLY the JSON object, no other text.' }],
    });
    try {
      return { data: parseJSON(retry.text), provider: retry.provider };
    } catch {
      throw new ApiError(502, 'The AI returned an unexpected answer. Please try again.');
    }
  }
}

/** Snapshot of provider health for the admin dashboard. */
export function getProviderHealth() {
  return PROVIDERS.map((provider) => {
    const h = health.get(provider.name);
    return {
      name: provider.name,
      enabled: provider.isEnabled(),
      textModels: provider.models('text'),
      visionModels: provider.models('vision'),
      keys: provider.keyStatus?.() ?? null, // per-key availability (labels only, never the keys)
      circuit: isCircuitOpen(provider.name) ? 'open' : 'closed',
      reopensAt: isCircuitOpen(provider.name) ? new Date(h.openUntil) : null,
      successes: h.successes,
      failures: h.failures,
      consecutiveFailures: h.consecutiveFailures,
      averageLatencyMs: h.successes ? Math.round(h.totalLatencyMs / h.successes) : null,
      lastSuccessAt: h.lastSuccessAt,
      lastError: h.lastError,
      lastErrorAt: h.lastErrorAt,
    };
  });
}

/** True when at least one provider is configured (used for the AI status endpoint). */
export const isAIConfigured = () => PROVIDERS.some((p) => p.isEnabled());
