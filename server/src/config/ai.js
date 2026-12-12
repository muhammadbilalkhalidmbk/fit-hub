import './env.js'; // make sure .env is loaded first

const list = (value) => (value || '').split(',').map((s) => s.trim()).filter(Boolean);
const number = (value, fallback) => (Number.isFinite(Number(value)) && value !== '' ? Number(value) : fallback);

/**
 * AI configuration. Everything comes from server-side environment variables;
 * none of it is ever sent to the browser.
 */
export const aiConfig = {
  timeoutMs: number(process.env.AI_TIMEOUT_MS, 30_000),
  maxRetries: number(process.env.AI_MAX_RETRIES, 1),
  circuitBreaker: {
    failureThreshold: number(process.env.AI_BREAKER_FAILURES, 3),
    cooldownMs: number(process.env.AI_BREAKER_COOLDOWN_MS, 60_000),
  },
  /** Successful AI calls allowed per user per day. */
  dailyLimits: {
    member: number(process.env.AI_DAILY_LIMIT_MEMBER, 100),
    basic: number(process.env.AI_DAILY_LIMIT_BASIC, 15),
  },
  providers: {
    gemini: {
      /** Several keys may be given (comma-separated); when one hits its limit the next is used. */
      apiKeys: list(process.env.GEMINI_API_KEY),
      textModels: list(process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite'),
      visionModels: list(process.env.GEMINI_VISION_MODEL || process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite'),
    },
    groq: {
      apiKey: process.env.GROQ_API_KEY || '',
      textModels: list(process.env.GROQ_MODEL || 'openai/gpt-oss-120b'),
      visionModels: list(process.env.GROQ_VISION_MODEL || ''),
    },
    openrouter: {
      enabled: process.env.OPENROUTER_ENABLED === 'true',
      apiKey: process.env.OPENROUTER_API_KEY || '',
      textModels: list(process.env.OPENROUTER_MODEL || ''),
      visionModels: list(process.env.OPENROUTER_VISION_MODEL || ''),
      /** Paid models are refused unless explicitly allowed. */
      allowPaid: process.env.OPENROUTER_ALLOW_PAID === 'true',
      dailyRequestLimit: number(process.env.OPENROUTER_DAILY_LIMIT, 200),
    },
  },
  usdaApiKey: process.env.USDA_API_KEY || 'DEMO_KEY',
};
