import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it, mock } from 'node:test';

// Keys must exist before the module is imported (the provider list is built at import time).
process.env.GEMINI_API_KEY = 'key-one,key-two';
process.env.GROQ_API_KEY = 'groq-key';
process.env.OPENROUTER_API_KEY = 'or-key';
process.env.OPENROUTER_ENABLED = 'true';
process.env.OPENROUTER_MODEL = 'vendor/free-model:free,vendor/paid-model';
process.env.LOG_LEVEL = 'silent';

const { PROVIDERS, ProviderError } = await import('../../../src/services/ai/providers.js');
const [gemini, groq, openrouter] = PROVIDERS;

const reply = (body, status = 200) => ({ ok: status < 400, status, json: async () => body });
const geminiOk = (text = 'hi') => reply({ candidates: [{ content: { parts: [{ text }] } }], usageMetadata: { promptTokenCount: 3, candidatesTokenCount: 4 } });
const options = (extra = {}) => ({ model: 'm', system: 'be nice', messages: [{ role: 'user', content: 'hello' }], maxTokens: 100, temperature: 0.5, ...extra });

let requests;
const stubFetch = (...responses) => {
  requests = [];
  let i = 0;
  mock.method(globalThis, 'fetch', async (url, init) => {
    requests.push({ url, init, body: JSON.parse(init.body) });
    const next = responses[Math.min(i++, responses.length - 1)];
    if (next instanceof Error) throw next;
    return next;
  });
};

beforeEach(() => {
  // give every Gemini key a clean slate
  gemini.keyStatus();
});
afterEach(() => mock.restoreAll());

describe('provider list', () => {
  it('is ordered Gemini, Groq, OpenRouter', () => {
    assert.deepEqual(PROVIDERS.map((p) => p.name), ['gemini', 'groq', 'openrouter']);
  });

  it('knows which providers are enabled', () => {
    assert.equal(gemini.isEnabled(), true);
    assert.equal(groq.isEnabled(), true);
    assert.equal(openrouter.isEnabled(), true);
  });

  it('never uses paid OpenRouter models unless explicitly allowed', () => {
    assert.deepEqual(openrouter.models('text'), ['vendor/free-model:free']);
  });

  it('uses separate model lists for text and vision', () => {
    assert.ok(gemini.models('text').length > 0);
    assert.ok(Array.isArray(gemini.models('vision')));
  });
});

describe('ProviderError and HTTP handling', () => {
  it('carries status and retryable flag', () => {
    const error = new ProviderError('x', { status: 429, retryable: true });
    assert.deepEqual([error.status, error.retryable], [429, true]);
  });

  it('treats network failures as retryable', async () => {
    stubFetch(new Error('ECONNRESET'));
    await assert.rejects(groq.call(options()), (e) => e.retryable === true && /Network error/.test(e.message));
  });

  it('reports a timeout clearly', async () => {
    stubFetch(Object.assign(new Error('t'), { name: 'TimeoutError' }));
    await assert.rejects(groq.call(options()), /timed out/);
  });

  it('marks 429, 408 and 5xx as retryable and other 4xx as final', async () => {
    for (const [status, retryable] of [[429, true], [408, true], [500, true], [503, true], [400, false], [401, false], [404, false]]) {
      stubFetch(reply({ error: { message: 'nope' } }, status));
      await assert.rejects(groq.call(options()), (e) => e.status === status && e.retryable === retryable, `status ${status}`);
    }
  });

  it('survives an error body that is not JSON', async () => {
    mock.method(globalThis, 'fetch', async () => ({ ok: false, status: 502, json: async () => { throw new Error('html'); } }));
    await assert.rejects(groq.call(options()), /HTTP 502/);
  });
});

describe('Gemini adapter', () => {
  it('sends the key in a header, maps roles and returns text with token counts', async () => {
    stubFetch(geminiOk('answer'));
    const result = await gemini.call(options({ messages: [{ role: 'user', content: 'a' }, { role: 'assistant', content: 'b' }, { role: 'user', content: 'c' }] }));
    assert.deepEqual(result, { text: 'answer', inputTokens: 3, outputTokens: 4 });
    const [{ url, init, body }] = requests;
    assert.match(url, /models\/m:generateContent$/);
    assert.equal(init.headers['x-goog-api-key'], 'key-one');
    assert.deepEqual(body.contents.map((c) => c.role), ['user', 'model', 'user']);
    assert.equal(body.systemInstruction.parts[0].text, 'be nice');
  });

  it('attaches images only to the last message and asks for JSON when requested', async () => {
    stubFetch(geminiOk());
    await gemini.call(options({ json: true, images: [{ mimeType: 'image/png', base64: 'AAA' }], messages: [{ role: 'user', content: 'a' }, { role: 'user', content: 'b' }] }));
    const { body } = requests[0];
    assert.equal(body.contents[0].parts.length, 1);
    assert.deepEqual(body.contents[1].parts[1].inline_data, { mime_type: 'image/png', data: 'AAA' });
    assert.equal(body.generationConfig.responseMimeType, 'application/json');
  });

  it('turns a safety block into a final error and an empty answer into a retryable one', async () => {
    stubFetch(reply({ promptFeedback: { blockReason: 'SAFETY' } }));
    await assert.rejects(gemini.call(options()), (e) => /Blocked/.test(e.message) && e.retryable === false);
    stubFetch(reply({ candidates: [] }));
    await assert.rejects(gemini.call(options()), (e) => /Empty/.test(e.message) && e.retryable === true);
  });

  it('rotates to the next key when one hits its limit, and rests the first', async () => {
    stubFetch(reply({ error: { message: 'Quota hit. Please retry in 2.5s' } }, 429), geminiOk('from key two'));
    const result = await gemini.call(options());
    assert.equal(result.text, 'from key two');
    assert.equal(requests[1].init.headers['x-goog-api-key'], 'key-two');
    const [first, second] = gemini.keyStatus();
    assert.equal(first.available, false);
    assert.ok(first.restingUntil instanceof Date);
    assert.equal(second.available, true);
    assert.ok(first.lastError.length > 0);
  });

  it('reports "all keys resting" as a retryable 429 so the next provider is tried', async () => {
    stubFetch(reply({ error: { message: 'bad key' } }, 403), reply({ error: { message: 'daily quota' } }, 429));
    await assert.rejects(gemini.call(options()), (e) => e.status === 429 && e.retryable === true && /unavailable/.test(e.message));
    await assert.rejects(gemini.call(options()), /resting after hitting their limits/);
  });
});

describe('OpenAI-compatible adapters (Groq / OpenRouter)', () => {
  const ok = (text = 'hey') => reply({ choices: [{ message: { content: ` ${text} ` } }], usage: { prompt_tokens: 5, completion_tokens: 6 } });

  it('sends a bearer token, the system prompt first, and enforces a minimum token budget', async () => {
    stubFetch(ok());
    const result = await groq.call(options({ maxTokens: 50, json: true }));
    assert.deepEqual(result, { text: 'hey', inputTokens: 5, outputTokens: 6 });
    const [{ init, body }] = requests;
    assert.equal(init.headers.Authorization, 'Bearer groq-key');
    assert.deepEqual(body.messages[0], { role: 'system', content: 'be nice' });
    assert.equal(body.max_tokens, 1024);
    assert.deepEqual(body.response_format, { type: 'json_object' });
  });

  it('keeps a larger token budget as it is', async () => {
    stubFetch(ok());
    await groq.call(options({ maxTokens: 4000 }));
    assert.equal(requests[0].body.max_tokens, 4000);
  });

  it('sends images as image_url parts on the last message', async () => {
    stubFetch(ok());
    await groq.call(options({ images: [{ mimeType: 'image/jpeg', base64: 'BBB' }] }));
    const content = requests[0].body.messages.at(-1).content;
    assert.equal(content[1].image_url.url, 'data:image/jpeg;base64,BBB');
  });

  it('does not ask OpenRouter for JSON mode and adds its extra headers and body fields', async () => {
    stubFetch(ok());
    await openrouter.call(options({ json: true }));
    const [{ init, body }] = requests;
    assert.equal(body.response_format, undefined);
    assert.equal(init.headers['X-Title'], 'FitHub AI Coach');
    assert.deepEqual(body.reasoning, { effort: 'low', exclude: true });
  });

  it('treats an empty reply as a retryable error', async () => {
    stubFetch(reply({ choices: [{ message: { content: '  ' } }] }));
    await assert.rejects(groq.call(options()), (e) => /Empty/.test(e.message) && e.retryable);
  });
});
