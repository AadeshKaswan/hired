import API from '../api';

export const uploadResume = (file) => {
  const formData = new FormData();
  formData.append('file', file);
  return API.post('/resume/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};

export const analyzeResume = (resumeId, connection, signal) =>
  API.post('/resume/analyze', connection ? { resumeId, ai: connection } : { resumeId }, { signal });

export const getAiProviders = (signal) => API.get('/resume/ai/providers', { signal });

export const testAiConnection = (connection, signal) => API.post('/resume/ai/test', connection, { signal });

export const getAnalysis = (analysisId, signal) => {
  return API.get(`/resume/analysis/${analysisId}`, { signal });
};

export const getHistory = () => {
  return API.get('/resume/history');
};