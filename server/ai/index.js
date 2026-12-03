const createGemini = require('./gemini');
const createOpenAI = require('./openai');
const { reportSchema, validateReport } = require('./schema');
const { ProviderError, normalizeProviderError } = require('./errors');

const providers = {
  gemini: { label: 'Google Gemini', create: createGemini, models: [
    { id: 'gemini-3.1-flash-lite', label: 'Gemini 3.1 Flash-Lite' },
    { id: 'gemini-3.6-flash', label: 'Gemini 3.6 Flash' }
  ] },
  openai: { label: 'OpenAI', create: createOpenAI, models: [
    { id: 'gpt-4.1-mini', label: 'GPT-4.1 mini' },
    { id: 'gpt-5.4-mini', label: 'GPT-5.4 mini' }
  ] }
};

function providerOptions() {
  return Object.entries(providers).map(([id, { label, models }]) => ({ id, label, models }));
}

function resolveSettings(settings, allowDefault = false) {
  if (settings === undefined && allowDefault) {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) throw new ProviderError('provider_not_configured');
    return { provider: 'gemini', model: process.env.GEMINI_MODEL?.trim() || providers.gemini.models[0].id, apiKey };
  }
  if (!settings || typeof settings !== 'object' || Array.isArray(settings) ||
      Object.keys(settings).length !== 3 || typeof settings.provider !== 'string' || !Object.hasOwn(providers, settings.provider) ||
      !providers[settings.provider].models.some(model => model.id === settings.model) ||
      typeof settings.apiKey !== 'string' || !/^[\x21-\x7e]{12,512}$/.test(settings.apiKey)) {
    throw new ProviderError('invalid_configuration');
  }
  return { provider: settings.provider, model: settings.model, apiKey: settings.apiKey };
}

async function generate(settings, { prompt, pdf, schema, timeout }) {
  const signal = AbortSignal.timeout(timeout);
  try {
    const adapter = providers[settings.provider].create({ ...settings, timeout });
    const output = await adapter.generate({ prompt, pdf, schema, signal });
    if (typeof output !== 'string' || !output.trim()) throw new ProviderError('malformed_response');
    return output;
  } catch (err) {
    throw signal.aborted ? new ProviderError('provider_timeout') : normalizeProviderError(err);
  }
}

async function analyze(settings, { prompt, pdf }) {
  const output = await generate(settings, { prompt, pdf, schema: reportSchema, timeout: 35000 });
  if (output.length > 50000) throw new ProviderError('malformed_response');
  let report;
  try {
    report = JSON.parse(output);
  } catch {
    throw new ProviderError('malformed_response');
  }
  if (!validateReport(report)) throw new ProviderError('malformed_response');
  return report;
}

async function testConnection(settings) {
  await generate(settings, { prompt: 'Reply with OK.', timeout: 12000 });
}

module.exports = { providerOptions, resolveSettings, analyze, testConnection };
