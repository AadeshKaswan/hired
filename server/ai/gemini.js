const { GoogleGenAI } = require('@google/genai');

function createGemini({ apiKey, model, timeout, Client = GoogleGenAI }) {
  const client = new Client({
    apiKey,
    vertexai: false,
    httpOptions: {
      baseUrl: 'https://generativelanguage.googleapis.com',
      fetch: (url, init) => {
        if (new URL(url).origin !== 'https://generativelanguage.googleapis.com') {
          throw new Error('Unexpected Gemini endpoint');
        }
        return fetch(url, { ...init, redirect: 'error' });
      },
      timeout,
      retryOptions: { attempts: 1 }
    }
  });
  return {
    async generate({ prompt, pdf, schema, signal }) {
      const parts = [{ text: prompt }];
      if (pdf) parts.push({ inlineData: { mimeType: 'application/pdf', data: pdf.toString('base64') } });
      const response = await client.models.generateContent({
        model,
        contents: [{ role: 'user', parts }],
        config: {
          abortSignal: signal,
          maxOutputTokens: schema ? 4096 : 128,
          ...(schema && { responseMimeType: 'application/json', responseJsonSchema: schema })
        }
      });
      return response.text;
    }
  };
}

module.exports = createGemini;
