import { aiConfig } from '../../config/ai.js';
import { createLogger } from '../../utils/logger.js';

const log = createLogger('ai');

/** An error from one AI provider. `retryable` errors move on to the next model/provider. */
export class ProviderError extends Error {
  constructor(message, { status = 0, retryable = false } = {}) {
    super(message);
    this.status = status;
    this.retryable = retryable;
  }
}

/** 429 / 5xx / network problems are temporary; 4xx (bad key, bad request) are not. */
const isRetryableStatus = (status) => status === 429 || status === 408 || status >= 500;

async function postJSON(url, { headers, body, signal }) {
  let response;
  try {
    response = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body), signal });
  } catch (err) {
    const timedOut = err.name === 'TimeoutError' || err.name === 'AbortError';
    throw new ProviderError(timedOut ? 'Request timed out' : `Network error: ${err.message}`, { retryable: true });
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = data?.error?.message || `HTTP ${response.status}`;
    throw new ProviderError(message.slice(0, 300), { status: response.status, retryable: isRetryableStatus(response.status) });
  }
  return data;
}

/* ---------------- Google Gemini ---------------- */

/**
 * Gemini key pool. Keys are tried in order; a key that hits its rate limit or
 * quota rests for the delay Google asks for (an hour for daily quotas), and a
 * rejected key rests for an hour. Other errors (overloaded model, timeouts) are
 * not the key's fault, so they go straight to the normal model/provider fallback.
 */
const GEMINI_KEY_REST = { rejectedMs: 60 * 60_000, dailyQuotaMs: 60 * 60_000, defaultMs: 60_000, maxMs: 10 * 60_000 };
const geminiKeys = aiConfig.providers.gemini.apiKeys.map((key, index) => ({ key, label: `#${index + 1}`, restUntil: 0, lastError: '' }));

/** How long a key should rest after an error, or 0 if the error isn't about the key. */
function geminiKeyRestMs(error) {
  if (error.status === 401 || error.status === 403 || (error.status === 400 && /api key/i.test(error.message))) {
    return GEMINI_KEY_REST.rejectedMs;
  }
  if (error.status !== 429) return 0;
  if (/per ?day|daily/i.test(error.message)) return GEMINI_KEY_REST.dailyQuotaMs;
  const retryIn = error.message.match(/retry in ([\d.]+)\s*s/i);
  return retryIn ? Math.min(GEMINI_KEY_REST.maxMs, Math.ceil(Number(retryIn[1]) * 1000)) : GEMINI_KEY_REST.defaultMs;
}

/** Gemini wants "model"/"user" roles and puts attached images on the last message. */
function toGeminiContents(messages, images) {
  return messages.map((message, index) => {
    const parts = [{ text: message.content }];
    const isLast = index === messages.length - 1;
    if (isLast && images?.length) {
      images.forEach((image) => parts.push({ inline_data: { mime_type: image.mimeType, data: image.base64 } }));
    }
    return { role: message.role === 'assistant' ? 'model' : 'user', parts };
  });
}

async function requestGemini(apiKey, { model, system, messages, images, json, maxTokens, temperature, signal }) {
  const data = await postJSON(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    headers: { 'x-goog-api-key': apiKey },
    body: {
      systemInstruction: { parts: [{ text: system }] },
      contents: toGeminiContents(messages, images),
      generationConfig: {
        temperature,
        maxOutputTokens: maxTokens,
        ...(json && { responseMimeType: 'application/json' }),
      },
    },
    signal,
  });

  if (data.promptFeedback?.blockReason) {
    throw new ProviderError(`Blocked by safety filters (${data.promptFeedback.blockReason})`);
  }
  const text = (data.candidates?.[0]?.content?.parts ?? []).map((part) => part.text ?? '').join('').trim();
  if (!text) throw new ProviderError('Empty response', { retryable: true });
  return {
    text,
    inputTokens: data.usageMetadata?.promptTokenCount ?? 0,
    outputTokens: data.usageMetadata?.candidatesTokenCount ?? 0,
  };
}

const gemini = {
  name: 'gemini',
  config: aiConfig.providers.gemini,
  isEnabled() {
    return geminiKeys.length > 0;
  },
  models(kind) {
    return kind === 'vision' ? this.config.visionModels : this.config.textModels;
  },
  /** Key health for monitoring — never exposes the keys themselves. */
  keyStatus() {
    const now = Date.now();
    return geminiKeys.map((k) => ({
      key: k.label,
      available: k.restUntil <= now,
      restingUntil: k.restUntil > now ? new Date(k.restUntil) : null,
      lastError: k.lastError,
    }));
  },
  async call(options) {
    const ready = geminiKeys.filter((k) => k.restUntil <= Date.now());
    if (ready.length === 0) {
      throw new ProviderError('All Gemini API keys are resting after hitting their limits', { status: 429, retryable: true });
    }

    let lastError;
    for (const entry of ready) {
      try {
        return await requestGemini(entry.key, options);
      } catch (error) {
        const restMs = geminiKeyRestMs(error);
        if (!restMs) throw error; // not a key problem: let the normal fallback handle it
        entry.restUntil = Date.now() + restMs;
        entry.lastError = error.message.slice(0, 200);
        log.warn(`Gemini key ${entry.label} resting for ${Math.round(restMs / 1000)}s: ${entry.lastError}`);
        lastError = error;
      }
    }
    // Every usable key failed with a key-level error: report it as a rate limit so the
    // client moves straight on to the next provider.
    throw new ProviderError(`All Gemini keys unavailable (${lastError.message})`, { status: 429, retryable: true });
  },
};

/* ---------------- OpenAI-compatible (Groq, OpenRouter) ---------------- */

function toOpenAIMessages(system, messages, images) {
  return [
    { role: 'system', content: system },
    ...messages.map((message, index) => {
      const isLast = index === messages.length - 1;
      if (!isLast || !images?.length) return { role: message.role, content: message.content };
      return {
        role: message.role,
        content: [
          { type: 'text', text: message.content },
          ...images.map((image) => ({ type: 'image_url', image_url: { url: `data:${image.mimeType};base64,${image.base64}` } })),
        ],
      };
    }),
  ];
}

function openAICompatible({ name, url, config, extraHeaders = {}, extraBody = {}, minTokens = 0, supportsJsonMode }) {
  return {
    name,
    config,
    isEnabled() {
      return Boolean(config.apiKey) && config.enabled !== false;
    },
    models(kind) {
      const models = kind === 'vision' ? config.visionModels : config.textModels;
      // Budget control: OpenRouter paid models are never used unless explicitly allowed.
      return config.allowPaid === false ? models.filter((model) => model.endsWith(':free')) : models;
    },
    async call({ model, system, messages, images, json, maxTokens, temperature, signal }) {
      const data = await postJSON(url, {
        headers: { Authorization: `Bearer ${config.apiKey}`, ...extraHeaders },
        body: {
          model,
          messages: toOpenAIMessages(system, messages, images),
          max_tokens: Math.max(maxTokens, minTokens),
          temperature,
          ...extraBody,
          ...(json && supportsJsonMode && { response_format: { type: 'json_object' } }),
        },
        signal,
      });
      const text = data.choices?.[0]?.message?.content?.trim();
      if (!text) throw new ProviderError('Empty response', { retryable: true });
      return { text, inputTokens: data.usage?.prompt_tokens ?? 0, outputTokens: data.usage?.completion_tokens ?? 0 };
    },
  };
}

const groq = openAICompatible({
  name: 'groq',
  url: 'https://api.groq.com/openai/v1/chat/completions',
  config: aiConfig.providers.groq,
  minTokens: 1024, // gpt-oss reasons before answering; a tiny budget would leave no room for the reply
  supportsJsonMode: true,
});

const openrouter = openAICompatible({
  name: 'openrouter',
  url: 'https://openrouter.ai/api/v1/chat/completions',
  config: aiConfig.providers.openrouter,
  extraHeaders: { 'X-Title': 'FitHub AI Coach' },
  // Several free models reason before answering; keep reasoning short and leave room for the reply.
  extraBody: { reasoning: { effort: 'low', exclude: true } },
  minTokens: 1024,
  supportsJsonMode: false, // free models vary; JSON is enforced by the prompt instead
});

/** Providers in priority order: Gemini first, then Groq, then OpenRouter. */
export const PROVIDERS = [gemini, groq, openrouter];
