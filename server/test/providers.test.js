const assert = require('node:assert/strict');
const { test } = require('node:test');
const { analyze, providerOptions, resolveSettings, testConnection } = require('../ai');
const { normalizeProviderError } = require('../ai/errors');
const { reportSchema, validateReport } = require('../ai/schema');

const keyA = 'dummy_gemini_key_for_test';
const keyB = 'dummy_openai_key_for_test';
const config = {
  gemini: { provider: 'gemini', model: 'gemini-3.1-flash-lite', apiKey: keyA },
  openai: { provider: 'openai', model: 'gpt-4.1-mini', apiKey: keyB }
};
const report = Object.fromEntries(Object.entries(reportSchema.properties).map(([key, field]) => [
  key, { boolean: true, integer: 76, array: [], string: '' }[field.type]
]));

test('catalog permits only curated providers and models and excludes credentials', () => {
  assert.deepEqual(providerOptions().map(item => item.id), ['gemini', 'openai']);
  assert.equal(JSON.stringify(providerOptions()).includes('apiKey'), false);
  assert.deepEqual(resolveSettings(config.gemini), config.gemini);
  for (const invalid of [
    null, {}, { ...config.gemini, provider: '__proto__' }, { ...config.gemini, provider: ['gemini'] },
    { ...config.gemini, model: 'unlisted' }, { ...config.gemini, apiKey: '   ' },
    { ...config.gemini, baseURL: 'https://example.test' }
  ]) {
    assert.throws(() => resolveSettings(invalid, true), { code: 'invalid_configuration' });
  }
});

test('both SDKs use the same strict schema and isolate concurrent keys at official endpoints', async t => {
  const calls = [];
  const pdf = Buffer.from('%PDF mock');
  t.mock.method(globalThis, 'fetch', async (input, init) => {
    const request = new Request(input, init);
    const { hostname } = new URL(request.url);
    const payload = await request.json();
    calls.push({ hostname, payload });
    assert.equal(request.url.includes(keyA) || request.url.includes(keyB), false);
    assert.equal(JSON.stringify(payload).includes(keyA) || JSON.stringify(payload).includes(keyB), false);
    if (hostname === 'generativelanguage.googleapis.com') {
      assert.equal(request.headers.get('x-goog-api-key'), keyA);
      assert.equal(request.headers.get('authorization'), null);
      if (payload.generationConfig.responseJsonSchema) {
        assert.deepEqual(payload.generationConfig.responseJsonSchema, reportSchema);
        assert.equal(payload.contents[0].parts[1].inlineData.data, pdf.toString('base64'));
      }
      const value = payload.generationConfig.responseJsonSchema ? JSON.stringify(report) : 'OK';
      return Response.json({ candidates: [{ content: { role: 'model', parts: [{ text: value }] } }] });
    }
    assert.equal(hostname, 'api.openai.com');
    assert.equal(request.headers.get('authorization'), 'Bearer ' + keyB);
    assert.equal(request.headers.get('x-goog-api-key'), null);
    assert.equal(payload.store, false);
    if (payload.text) {
      assert.deepEqual(payload.text.format.schema, reportSchema);
      assert.equal(payload.text.format.strict, true);
      assert.equal(payload.input[0].content[1].file_data, 'data:application/pdf;base64,' + pdf.toString('base64'));
    }
    const value = payload.text ? JSON.stringify(report) : 'OK';
    return Response.json({ object: 'response', status: 'completed', output: [{ type: 'message', content: [{ type: 'output_text', text: value }] }] });
  });

  const [gemini, openai] = await Promise.all([
    analyze(resolveSettings(config.gemini), { prompt: 'Analyze sample', pdf }),
    analyze(resolveSettings(config.openai), { prompt: 'Analyze sample', pdf })
  ]);
  assert.deepEqual(gemini, report);
  assert.deepEqual(openai, report);
  await Promise.all([testConnection(resolveSettings(config.gemini)), testConnection(resolveSettings(config.openai))]);
  const probes = calls.filter(({ payload }) => !payload.text && !payload.generationConfig?.responseJsonSchema);
  assert.equal(probes.length, 2);
  for (const { payload } of probes) {
    assert.match(JSON.stringify(payload), /Reply with OK/);
    assert.doesNotMatch(JSON.stringify(payload), /input_file|inlineData|base64/);
  }
});

test('provider rejection does not fall back or expose provider diagnostics', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ error: { code: 'invalid_api_key', message: 'Rejected ' + keyB } }, { status: 401 })
  );
  await assert.rejects(testConnection(resolveSettings(config.openai, true)), err => {
    assert.equal(err.code, 'invalid_credentials');
    assert.doesNotMatch(err.message, new RegExp(keyB));
    return true;
  });
  assert.equal(fetch.mock.callCount(), 1);
});

test('invalid JSON or invalid schema is rejected', async t => {
  for (const output of ['{broken', '{}', JSON.stringify({ ...report, atsScore: 101 }), JSON.stringify({ ...report, extra: 'x' })]) {
    t.mock.method(globalThis, 'fetch', async () =>
      Response.json({ object: 'response', status: 'completed', output: [{ type: 'message', content: [{ type: 'output_text', text: output }] }] })
    );
    await assert.rejects(analyze(resolveSettings(config.openai), { prompt: 'sample' }), { code: 'malformed_response' });
    t.mock.restoreAll();
  }
  assert.equal(validateReport(report), true);
});

test('provider failures have stable, distinct error codes', () => {
  for (const [error, code] of [
    [{ status: 429, code: 'insufficient_quota' }, 'insufficient_credits'],
    [{ status: 429 }, 'quota_exhausted'],
    [{ status: 404 }, 'model_unavailable'],
    [{ status: 400, message: 'API_KEY_INVALID' }, 'invalid_credentials'],
    [{ name: 'APIConnectionTimeoutError' }, 'provider_timeout'],
    [{ name: 'APIConnectionError' }, 'provider_network'],
    [{ status: 400 }, 'provider_error']
  ]) assert.equal(normalizeProviderError(error).code, code);
});
