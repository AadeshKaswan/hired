import { useEffect, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { analyzeResume, getAnalysis } from '../services/resumeService';
import { useAi } from '../context/AiContext';
import AiConfiguration from '../components/AiConfiguration';

const CircularProgress = ({ value }) => (
  <div className="relative w-32 h-32 mx-auto">
    <svg className="w-full h-full" viewBox="0 0 36 36">
      <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
        fill="none" stroke="#e5e7eb" strokeWidth="3" />
      <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831"
        fill="none" stroke="#6366f1"
        strokeWidth="3"
        strokeDasharray={`${value}, 100`}
        strokeLinecap="round" />
    </svg>
    <span className="absolute inset-0 flex items-center justify-center text-2xl font-bold text-indigo-600">{value}</span>
  </div>
);

const AnalysisResultPage = () => {
  const { resumeId, analysisId } = useParams();
  const { connection } = useAi();
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(Boolean(analysisId));
  const [error, setError] = useState(null);
  const [defaultAvailable, setDefaultAvailable] = useState(false);
  const pending = useRef(null);

  useEffect(() => () => pending.current?.abort(), []);

  useEffect(() => {
    if (!analysisId) return;
    const controller = new AbortController();
    getAnalysis(analysisId, controller.signal)
      .then(({ data }) => setAnalysis(data))
      .catch(err => {
        if (!controller.signal.aborted) setError({ message: err.response?.data?.message || 'Could not load this report.' });
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [analysisId]);

  async function runAnalysis() {
    if (pending.current || (!connection && !defaultAvailable)) return;
    const controller = new AbortController();
    pending.current = controller;
    setLoading(true);
    setError(null);
    try {
      const { data } = await analyzeResume(resumeId, connection, controller.signal);
      if (!controller.signal.aborted) setAnalysis(data);
    } catch (err) {
      if (!controller.signal.aborted) {
        const detail = err.response?.data;
        setError({
          message: detail?.message || 'Analysis failed. Please try again.',
          isRateLimit: err.response?.status === 429,
          isNotResume: Boolean(detail?.isNotResume)
        });
      }
    } finally {
      pending.current = null;
      if (!controller.signal.aborted) setLoading(false);
    }
  }

  if (!analysisId && !analysis && !loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 px-4 py-10">
        <div className="mx-auto max-w-3xl space-y-5">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Analyze your résumé</h1>
          <AiConfiguration onReady={setDefaultAvailable} />
          {error && <p role="alert" className="rounded-xl bg-red-50 dark:bg-red-950 px-4 py-3 text-sm text-red-800 dark:text-red-200">{error.message}</p>}
          <div className="flex flex-wrap items-center gap-4">
            <button type="button" onClick={runAnalysis} disabled={!connection && !defaultAvailable}
              className="rounded-xl bg-indigo-600 px-5 py-2.5 font-semibold text-white hover:bg-indigo-700 disabled:opacity-50">
              {connection ? 'Analyze with connected provider' : 'Analyze with Hired Gemini'}
            </button>
            <Link to="/resume/upload" className="text-sm font-medium text-indigo-700 dark:text-indigo-300">Upload a different résumé</Link>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-500 dark:text-gray-400">Analyzing your resume with AI...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center px-4">
        <div className={`rounded-2xl p-8 max-w-md text-center ${
          error.isRateLimit 
            ? 'bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800' 
            : 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800'
        }`}>
          <div className="text-4xl mb-4">{error.isRateLimit ? '⏳' : (error.isNotResume ? '📄' : '⚠️')}</div>
          <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-2">
            {error.isNotResume ? 'Document Not Recognized as Resume' : (error.isRateLimit ? 'High Traffic' : 'Analysis Notice')}
          </h2>
          <p className={`font-medium mb-4 text-sm leading-relaxed ${error.isRateLimit ? 'text-amber-700 dark:text-amber-300' : 'text-red-700 dark:text-red-300'}`}>
            {error.message}
          </p>
          {error.retryAfter && (
            <p className="text-amber-600 dark:text-amber-400 text-sm mb-4">
              {error.retryAfter}
            </p>
          )}
          <div className="flex flex-col sm:flex-row justify-center gap-3">
            <Link
              to="/resume/upload"
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-medium transition shadow-sm"
            >
              Upload Valid Resume
            </Link>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2.5 bg-gray-200 dark:bg-gray-800 hover:bg-gray-300 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-xl text-sm font-medium transition"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!analysis) return null;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 py-10 px-4">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-8 text-center">Resume Analysis</h1>

        {/* ATS Score */}
        <div className="flex justify-center mb-10">
          <CircularProgress value={analysis.atsScore || 0} />
        </div>

        {/* Candidate info */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <InfoCard title="Name" value={analysis.candidateName || 'Not found'} />
          <InfoCard title="Email" value={analysis.email || 'Not found'} />
          <InfoCard title="Phone" value={analysis.phone || 'Not found'} />
        </div>

        {/* Detailed sections */}
        <Section title="Skills" items={analysis.skills} />
        <Section title="Education" items={analysis.education} />
        <Section title="Experience" items={analysis.experience} />
        <Section title="Projects" items={analysis.projects} />
        <Section title="Certifications" items={analysis.certifications} />
        <Section title="Strengths" items={analysis.strengths} />
        <Section title="Weaknesses" items={analysis.weaknesses} />
        <Section title="Missing Skills" items={analysis.missingSkills} />
        <Section title="Suggested Improvements" items={analysis.improvements} />
        <Section title="Recommended Job Roles" items={analysis.recommendedRoles} />

        {/* Summary */}
        {analysis.summary && (
          <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm mt-8">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Summary</h3>
            <p className="text-gray-600 dark:text-gray-300 leading-relaxed">{analysis.summary}</p>
          </div>
        )}
      </div>
    </div>
  );
};

const InfoCard = ({ title, value }) => (
  <div className="bg-white dark:bg-gray-800 p-4 rounded-2xl shadow-sm">
    <p className="text-sm text-gray-500 dark:text-gray-400">{title}</p>
    <p className="text-gray-900 dark:text-white font-medium">{value || '—'}</p>
  </div>
);

const Section = ({ title, items }) => {
  if (!items || (Array.isArray(items) && items.length === 0)) return null;

  // Handle both array and string inputs
  const itemList = Array.isArray(items) ? items : items.split(',').map(s => s.trim());

  if (itemList.length === 0) return null;

  return (
    <div className="mb-6">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">{title}</h3>
      <div className="flex flex-wrap gap-2">
        {itemList.map((item, idx) => (
          <span key={idx} className="bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 px-3 py-1 rounded-full text-sm">
            {item}
          </span>
        ))}
      </div>
    </div>
  );
};

export default AnalysisResultPage;