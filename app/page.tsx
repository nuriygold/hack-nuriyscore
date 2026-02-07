'use client';

import { useState } from 'react';

export default function Home() {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setResult(null);

    try {
      // Step 1: Extract content
      const extractRes = await fetch('/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      });
      const extractData = await extractRes.json();
      
      if (!extractData.success) throw new Error('Failed to extract content');

      // Step 2: Analyze with AI
      const analyzeRes = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: extractData.content }),
      });
      const analyzeData = await analyzeRes.json();
      
      if (!analyzeData.success) throw new Error('Failed to analyze content');

      // Step 3: Calculate score
      const scoreRes = await fetch('/api/score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ evidence: analyzeData.evidence, productUrl: url }),
      });
      const scoreData = await scoreRes.json();
      
      if (!scoreData.success) throw new Error('Failed to calculate score');

      setResult(scoreData.assessment);
    } catch (err: any) {
      setError(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const getBadgeColor = (score: number) => {
    if (score >= 80) return 'bg-yellow-400 text-yellow-900';
    if (score >= 70) return 'bg-amber-200 text-amber-900';
    if (score >= 60) return 'bg-stone-300 text-stone-900';
    return 'bg-gray-200 text-gray-700';
  };

  const getBadgeLabel = (score: number) => {
    if (score >= 90) return 'Exceptional';
    if (score >= 80) return 'Highly Transparent';
    if (score >= 70) return 'Good';
    if (score >= 60) return 'Moderate';
    return 'Developing';
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 p-8">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold text-gray-900 mb-4">
            Save the Kids! 💎
          </h1>
          <p className="text-xl text-gray-600">
            AI-powered jewelry sustainability & labor verification
          </p>
          <p className="text-sm text-gray-500 mt-2">
            Every yellow flag is a kid we need to save.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mb-8">
          <div className="bg-white rounded-lg shadow-lg p-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Paste Jewelry Product URL
            </label>
            <div className="flex gap-3">
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://example.com/jewelry-product"
                required
                className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
              <button
                type="submit"
                disabled={loading}
                className="px-8 py-3 bg-purple-600 text-white rounded-lg font-semibold hover:bg-purple-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition"
              >
                {loading ? 'Analyzing...' : 'Analyze'}
              </button>
            </div>
          </div>
        </form>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-8">
            <p className="text-red-800">{error}</p>
          </div>
        )}

        {result && (
          <div className="bg-white rounded-lg shadow-lg p-8">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h2 className="text-3xl font-bold text-gray-900">{result.brand_name}</h2>
                <p className="text-gray-500 text-sm mt-1">nuriy Score Assessment</p>
              </div>
              <div className={`w-32 h-32 rounded-full ${getBadgeColor(result.total_score)} flex flex-col items-center justify-center shadow-lg`}>
                <div className="text-4xl font-bold">{result.total_score}</div>
                <div className="text-xs font-semibold">{getBadgeLabel(result.total_score)}</div>
              </div>
            </div>

            <div className="space-y-6">
              <ScoreBar label="D - Durability" score={result.d_score} max={30} />
              <ScoreBar label="M - Material Sourcing" score={result.m_score} max={25} />
              <ScoreBar label="L - Labor Practices" score={result.l_score} max={20} />
              <ScoreBar label="C - Certifications" score={result.c_score} max={30} />
              <ScoreBar label="E - Environment" score={result.e_score} max={10} />
            </div>

            {result.flags && result.flags.length > 0 && (
              <div className="mt-8 bg-yellow-50 border border-yellow-200 rounded-lg p-6">
                <h3 className="text-lg font-semibold text-yellow-900 mb-3 flex items-center gap-2">
                  ⚠️ Missing Evidence
                </h3>
                <div className="space-y-2">
                  {result.flags.map((flag: any, i: number) => (
                    <div key={i} className="flex items-start gap-2">
                      <span className="text-yellow-700 font-mono text-sm">{flag.component}:</span>
                      <span className="text-yellow-800 text-sm">{flag.message}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}

function ScoreBar({ label, score, max }: { label: string; score: number; max: number }) {
  const percentage = (score / max) * 100;
  
  return (
    <div>
      <div className="flex justify-between mb-2">
        <span className="font-medium text-gray-700">{label}</span>
        <span className="text-gray-600">{score}/{max}</span>
      </div>
      <div className="w-full bg-gray-200 rounded-full h-3">
        <div
          className="bg-purple-600 h-3 rounded-full transition-all"
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}

