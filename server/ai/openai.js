const OpenAI = require('openai');

function createOpenAI({ apiKey, model, timeout, Client = OpenAI }) {
  const client = new Client({
    apiKey,
    organization: null,
    project: null,
    fetchOptions: { redirect: 'error' },
    baseURL: 'https://api.openai.com/v1',
    timeout,
    maxRetries: 0,
    logLevel: 'off'
  });
  return {
    async generate({ prompt, pdf, schema, signal }) {
      const content = [{ type: 'input_text', text: prompt }];
      if (pdf) content.push({
        type: 'input_file', filename: 'resume.pdf',
        file_data: 'data:application/pdf;base64,' + pdf.toString('base64')
      });
      const response = await client.responses.create({
        model,
        input: [{ role: 'user', content }],
        store: false,
        max_output_tokens: schema ? 4096 : 128,
        ...(model === 'gpt-5.4-mini' && { reasoning: { effort: 'none' } }),
        ...(schema && { text: { format: { type: 'json_schema', name: 'resume_report', strict: true, schema } } })
      }, { signal });
      return response.status === 'completed' ? response.output_text : undefined;
    }
  };
}

module.exports = createOpenAI;
