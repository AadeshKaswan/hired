import { useEffect, useRef, useState } from 'react';
import { useAi } from '../context/AiContext';
import { getAiProviders, testAiConnection } from '../services/resumeService';

const keyLinks = {
  gemini: { name: 'Google AI Studio', href: 'https://aistudio.google.com/api-keys' },
  openai: { name: 'OpenAI Platform', href: 'https://platform.openai.com/api-keys' }
};

const descriptions = {
  gemini: 'Google?s Flash models for text and PDF analysis.',
  openai: 'OpenAI?s mini models for text and PDF analysis.'
};

const buttonStyle = 'rounded-xl px-4 py-2.5 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 disabled:opacity-50';

export default function AiConfiguration({ disabled = false, onReady }) {
  const { connection, setConnection } = useAi();
  const [catalog, setCatalog] = useState(null);
  const [selected, setSelected] = useState({ provider: '', model: '' });
  const [apiKey, setApiKey] = useState('');
  const [visible, setVisible] = useState(false);
  const [testing, setTesting] = useState(false);
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    getAiProviders(controller.signal).then(({ data }) => {
      if (!controller.signal.aborted) {
        setCatalog(data);
        onReady?.(data.defaultAvailable);
      }
    }).catch(() => {
      if (!controller.signal.aborted) setError('Provider options could not load. Refresh and try again.');
    });
    return () => controller.abort();
  }, [onReady]);

  useEffect(() => () => pending.current?.abort(), []);

  const providers = catalog?.providers || [];
  const provider = providers.find(item => item.id === (selected.provider || providers[0]?.id));
  const connectedProvider = providers.find(item => item.id === connection?.provider);
  const model = selected.model || provider?.models[0]?.id;
  const keyLink = keyLinks[provider?.id];
  const canTest = Boolean(provider && model && apiKey.trim() && !testing && !disabled);

  function resetVerification() {
    setVerified(false);
    setError('');
  }

  function clearDraft() {
    setApiKey('');
    setVisible(false);
    resetVerification();
  }

  async function test() {
    if (!canTest || pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    setTesting(true);
    resetVerification();
    try {
      await testAiConnection({ provider: provider.id, model, apiKey: apiKey.trim() }, controller.signal);
      if (!controller.signal.aborted) setVerified(true);
    } catch (err) {
      if (!controller.signal.aborted) {
        setError(err.response?.data?.message || 'The connection test failed. Try again.');
      }
    } finally {
      pending.current = null;
      if (!controller.signal.aborted) setTesting(false);
    }
  }

  return (
    <section aria-labelledby="ai-config-title" className="rounded-2xl border border-indigo-100 dark:border-indigo-900 bg-white dark:bg-gray-800 p-5 sm:p-7 text-left shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="ai-config-title" className="text-xl font-bold text-gray-900 dark:text-white">AI Configuration</h2>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
            {catalog?.defaultAvailable ? 'Use Hired?s Gemini connection or connect your own provider.' : 'Connect a provider to analyze your r?sum?.'}
          </p>
        </div>
        {connection && (
          <button type="button" disabled={disabled} onClick={() => { setConnection(null); clearDraft(); }} className={buttonStyle + ' bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-100'}>
            Disconnect
          </button>
        )}
      </div>

      {connection ? (
        <p role="status" className="mt-4 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 px-4 py-3 text-sm text-indigo-800 dark:text-indigo-200">
          Connected to {connectedProvider?.label || connection.provider} ? {connectedProvider?.models.find(item => item.id === connection.model)?.label || connection.model}
        </p>
      ) : provider && (
        <>
          <fieldset disabled={testing || disabled} className="mt-5">
            <legend className="mb-2 text-sm font-semibold text-gray-900 dark:text-white">Choose a provider</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {providers.map(item => (
                <label key={item.id} className="flex cursor-pointer items-start gap-3 rounded-xl border border-gray-200 px-4 py-3 has-[:checked]:border-indigo-500 has-[:checked]:bg-indigo-50 dark:border-gray-600 dark:has-[:checked]:bg-indigo-950/50">
                  <input type="radio" name="ai-provider" checked={provider.id === item.id}
                    onChange={() => { setSelected({ provider: item.id, model: '' }); clearDraft(); }}
                    className="mt-1 accent-indigo-600" />
                  <span>
                    <span className="block text-sm font-bold text-gray-900 dark:text-white">{item.label}</span>
                    <span className="block text-sm text-gray-600 dark:text-gray-300">{descriptions[item.id]}</span>
                  </span>
                </label>
              ))}
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_2fr]">
              <label className="text-sm font-medium text-gray-900 dark:text-white">
                Model
                <select value={model} onChange={event => { setSelected({ provider: provider.id, model: event.target.value }); resetVerification(); }}
                  className="mt-1 w-full rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-3 py-2.5">
                  {provider.models.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
                </select>
              </label>
              <div>
                <label htmlFor="provider-api-key" className="text-sm font-medium text-gray-900 dark:text-white">API key</label>
                <div className="mt-1 flex rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 focus-within:ring-2 focus-within:ring-indigo-500">
                  <input id="provider-api-key" type={visible ? 'text' : 'password'} autoComplete="off"
                    spellCheck={false} autoCapitalize="none" maxLength={512} value={apiKey}
                    onChange={event => { setApiKey(event.target.value); resetVerification(); }}
                    className="min-w-0 flex-1 rounded-xl bg-transparent px-3 py-2.5 text-sm text-gray-900 dark:text-white focus:outline-none" />
                  <button type="button" aria-pressed={visible} onClick={() => setVisible(value => !value)}
                    className="shrink-0 px-3 text-sm font-semibold text-indigo-700 dark:text-indigo-300">
                    {visible ? 'Hide key' : 'Show key'}
                  </button>
                </div>
              </div>
            </div>
          </fieldset>
          <p className="mt-3 text-sm text-gray-600 dark:text-gray-300">
            {keyLink && <>Create a key in <a href={keyLink.href} target="_blank" rel="noreferrer" className="font-semibold text-indigo-700 underline dark:text-indigo-300">{keyLink.name}</a>, paste it here, then test and connect.</>}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" disabled={!canTest} onClick={test} className={buttonStyle + ' border border-indigo-200 dark:border-indigo-700 text-indigo-700 dark:text-indigo-200'}>
              {testing ? 'Testing?' : 'Test connection'}
            </button>
            <button type="button" disabled={!verified || testing || disabled} onClick={() => {
              setConnection({ provider: provider.id, model, apiKey: apiKey.trim() });
              clearDraft();
            }} className={buttonStyle + ' bg-indigo-600 text-white hover:bg-indigo-700'}>
              Connect
            </button>
          </div>
        </>
      )}
      {verified && <p role="status" className="mt-3 text-sm text-green-700 dark:text-green-300">Connection verified. Select Connect to use this key.</p>}
      {error && <p role="alert" className="mt-3 text-sm text-red-700 dark:text-red-300">{error}</p>}
      {!catalog && !error && <p role="status" className="mt-3 text-sm text-gray-600 dark:text-gray-300">Loading provider options?</p>}
      <p className="mt-5 border-t border-gray-200 dark:border-gray-700 pt-4 text-xs leading-5 text-gray-600 dark:text-gray-300">
        Tests and analyses with your key use your provider quota or credits. When you analyze a r?sum?, its content is sent to the selected provider. Hired keeps your key in this tab?s memory until you disconnect, sign out, or reload.
      </p>
    </section>
  );
}
