import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it, mock } from 'node:test';
import { aiConfig } from '../../../src/config/ai.js';
import { AIUsageLog } from '../../../src/models/AIUsageLog.js';
import { generate, generateJSON, getProviderHealth, isAIConfigured, parseJSON } from '../../../src/services/ai/aiClient.js';
import { PROVIDERS, ProviderError } from '../../../src/services/ai/providers.js';

const realProviders = [...PROVIDERS];
const logged = [];

/** A fake provider: `script` is a list of results/errors returned call after call. */
function fakeProvider(name, script, { enabled = true } = {}) {
  const calls = [];
  return {
    name,
    calls,
    isEnabled: () => enabled,
    models: (kind) => (kind === 'vision' ? ['vision-model'] : ['text-model']),
    keyStatus: undefined,
    async call(options) {
      calls.push(options);
      const step = script[Math.min(calls.length - 1, script.length - 1)];
      if (step instanceof Error) throw step;
      return { text: step, inputTokens: 1, outputTokens: 2 };
    },
  };
}

const install = (...providers) => PROVIDERS.splice(0, PROVIDERS.length, ...providers);
const request = (extra = {}) => ({ task: 'test', system: 's', messages: [{ role: 'user', content: 'hi' }], ...extra });

beforeEach(() => {
  logged.length = 0;
  mock.method(AIUsageLog, 'create', async (entry) => { logged.push(entry); return entry; });
  mock.method(process.stderr, 'write', () => true);
  aiConfig.maxRetries = 0;
  aiConfig.circuitBreaker.failureThreshold = 1000;
});

afterEach(() => {
  mock.restoreAll();
  install(...realProviders);
});

describe('parseJSON', () => {
  it('parses plain JSON', () => assert.deepEqual(parseJSON('{"a":1}'), { a: 1 }));
  it('removes markdown code fences', () => assert.deepEqual(parseJSON('```json\n{"a":1}\n```'), { a: 1 }));
  it('finds JSON surrounded by chatter', () => assert.deepEqual(parseJSON('Sure! Here you go: {"a":[1,2]} Enjoy'), { a: [1, 2] }));
  it('handles top-level arrays', () => assert.deepEqual(parseJSON('result: [1,2,3]'), [1, 2, 3]));
  it('throws when there is no JSON at all', () => assert.throws(() => parseJSON('no json here'), /No JSON found/));
});

describe('generate (provider fallback)', () => {
  it('returns the first provider\'s answer and logs the successful call', async () => {
    const primary = fakeProvider('gemini', ['hello']);
    install(primary);
    const result = await generate(request({ userId: 'u1' }));
    assert.deepEqual(result, { text: 'hello', provider: 'gemini', model: 'text-model' });
    assert.equal(logged[0].success, true);
    assert.equal(logged[0].user, 'u1');
  });

  it('falls back to the next provider when the first fails with a non-retryable error', async () => {
    const bad = fakeProvider('gemini', [new ProviderError('bad key', { status: 401 })]);
    const good = fakeProvider('groq', ['from groq']);
    install(bad, good);
    assert.equal((await generate(request())).provider, 'groq');
    assert.equal(bad.calls.length, 1);
    assert.equal(logged.filter((l) => !l.success).length, 1);
  });

  it('moves on immediately after a 429 without retrying', async () => {
    aiConfig.maxRetries = 3;
    const limited = fakeProvider('gemini', [new ProviderError('rate limit', { status: 429, retryable: true })]);
    const good = fakeProvider('groq', ['ok']);
    install(limited, good);
    await generate(request());
    assert.equal(limited.calls.length, 1);
  });

  it('retries a temporary failure once before giving up on the model', async () => {
    aiConfig.maxRetries = 1;
    const flaky = fakeProvider('gemini', [new ProviderError('timeout', { retryable: true }), 'second time lucky']);
    install(flaky);
    assert.equal((await generate(request())).text, 'second time lucky');
    assert.equal(flaky.calls.length, 2);
  });

  it('skips disabled providers', async () => {
    const off = fakeProvider('gemini', ['never'], { enabled: false });
    const on = fakeProvider('groq', ['yes']);
    install(off, on);
    assert.equal((await generate(request())).text, 'yes');
    assert.equal(off.calls.length, 0);
  });

  it('only uses vision models when images are attached', async () => {
    const provider = fakeProvider('gemini', ['seen']);
    install(provider);
    const result = await generate(request({ images: [{ mimeType: 'image/png', base64: 'x' }] }));
    assert.equal(result.model, 'vision-model');
  });

  it('answers 503 when every provider fails', async () => {
    install(fakeProvider('gemini', [new ProviderError('down', { status: 500 })]), fakeProvider('groq', [new ProviderError('down', { status: 400 })]));
    await assert.rejects(generate(request()), (error) => error.statusCode === 503);
  });

  it('answers 503 when no provider is configured', async () => {
    install(fakeProvider('gemini', ['x'], { enabled: false }));
    await assert.rejects(generate(request()), (error) => error.statusCode === 503);
  });

  it('opens the circuit breaker after repeated failures and skips that provider', async () => {
    aiConfig.circuitBreaker.failureThreshold = 2;
    aiConfig.circuitBreaker.cooldownMs = 60_000;
    const broken = fakeProvider('openrouter', [new ProviderError('down', { status: 500 })]);
    broken.models = () => ['m1'];
    install(broken);
    // openrouter has a daily budget check against the database; stub it out
    mock.method(AIUsageLog, 'countDocuments', async () => 0);
    await assert.rejects(generate(request()));
    await assert.rejects(generate(request()));
    assert.equal(getProviderHealth().find((p) => p.name === 'openrouter').circuit, 'open');
    const callsSoFar = broken.calls.length;
    await assert.rejects(generate(request()));
    assert.equal(broken.calls.length, callsSoFar, 'an open circuit must not be called');
  });

  it('stops using OpenRouter once its daily request budget is used up', async () => {
    aiConfig.circuitBreaker.failureThreshold = 1000;
    const router = fakeProvider('openrouter', ['paid']);
    install(router);
    mock.method(AIUsageLog, 'countDocuments', async () => aiConfig.providers.openrouter.dailyRequestLimit);
    await assert.rejects(generate(request()), (error) => error.statusCode === 503);
    assert.equal(router.calls.length, 0);
  });
});

describe('generateJSON', () => {
  it('returns parsed data on the first try', async () => {
    install(fakeProvider('gemini', ['{"ok":true}']));
    assert.deepEqual((await generateJSON(request())).data, { ok: true });
  });

  it('asks once more when the first answer is not JSON', async () => {
    const provider = fakeProvider('gemini', ['sorry, no json', '{"fixed":1}']);
    install(provider);
    const result = await generateJSON(request());
    assert.deepEqual(result.data, { fixed: 1 });
    assert.equal(provider.calls.length, 2);
    assert.match(provider.calls[1].messages.at(-1).content, /not valid JSON/);
  });

  it('gives a 502 when the retry is also not JSON', async () => {
    install(fakeProvider('gemini', ['nope', 'still nope']));
    await assert.rejects(generateJSON(request()), (error) => error.statusCode === 502);
  });
});

describe('provider health', () => {
  it('lists every provider without exposing keys', () => {
    install(fakeProvider('gemini', ['x']));
    const [entry] = getProviderHealth();
    assert.equal(entry.name, 'gemini');
    assert.deepEqual(Object.keys(entry).filter((k) => /key$/i.test(k) && k !== 'keys'), []);
  });

  it('reports whether at least one provider is configured', () => {
    install(fakeProvider('gemini', ['x'], { enabled: false }));
    assert.equal(isAIConfigured(), false);
    install(fakeProvider('gemini', ['x']));
    assert.equal(isAIConfigured(), true);
  });
});
