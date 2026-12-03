const messages = {
  invalid_configuration: [400, 'Choose a supported provider and model, and enter a valid API key.'],
  provider_not_configured: [503, 'The Hired default provider is unavailable. Connect your own API key to continue.'],
  invalid_credentials: [403, 'The provider rejected this key or its permissions. Check the key and project access.'],
  quota_exhausted: [429, 'The provider quota or rate limit was reached. Check your provider dashboard and try again later.'],
  insufficient_credits: [402, 'The provider reports insufficient credits or a billing limit. Check your provider billing settings.'],
  model_unavailable: [422, 'This model is unavailable for your provider account. Choose another model.'],
  provider_timeout: [504, 'The AI provider took too long to respond. Try again.'],
  provider_network: [503, 'Hired could not reach the AI provider. Try again shortly.'],
  malformed_response: [502, 'The AI provider did not return a valid report. Try again or select another model.'],
  provider_error: [502, 'The AI provider could not complete this request. Try again shortly.']
};

class ProviderError extends Error {
  constructor(code) {
    const [status, message] = messages[code];
    super(message);
    this.code = code;
    this.status = status;
  }
}

function normalizeProviderError(err) {
  if (err instanceof ProviderError) return err;
  const status = Number(err?.status);
  // Provider diagnostics can contain key material. Use them only to classify the error.
  const detail = [err?.name, err?.code, err?.type, err?.message].join(' ').toLowerCase();
  if (status === 402 || /insufficient.quota|insufficient.credit|billing.hard.limit|billing.not.active|credit balance/.test(detail)) {
    return new ProviderError('insufficient_credits');
  }
  if (status === 429 || /resource_exhausted|rate_limit_exceeded/.test(detail)) return new ProviderError('quota_exhausted');
  if (status === 404 || /model_not_found|model.*not supported|model.*not available/.test(detail)) return new ProviderError('model_unavailable');
  if (status === 401 || status === 403 || /api_key_invalid|api key not valid/.test(detail)) return new ProviderError('invalid_credentials');
  if (status === 408 || status === 504 || /timeout|timed out|aborterror/i.test([err?.name, detail].join(' '))) {
    return new ProviderError('provider_timeout');
  }
  if (status >= 500 || /fetch failed|network|connection|econn|enotfound/.test(detail)) return new ProviderError('provider_network');
  return new ProviderError('provider_error');
}

module.exports = { ProviderError, normalizeProviderError };
