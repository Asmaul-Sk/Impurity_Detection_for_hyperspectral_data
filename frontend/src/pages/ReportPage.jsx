import { useParams, Link } from 'react-router-dom';
import { useEffect, useState, useRef } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Download, Printer, ArrowLeft } from 'lucide-react';

export default function ReportPage() {
  const { id } = useParams();
  const [result, setResult] = useState(null);
  const printRef = useRef();

  useEffect(() => {
    const stored = localStorage.getItem(`analysis_${id}`);
    if (stored) setResult(JSON.parse(stored));
  }, [id]);

  const handlePrint = () => window.print();

  if (!result) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4 text-slate-400">
        <p className="text-lg">Report not found.</p>
        <Link to="/history" className="text-green-400 hover:underline text-sm">Go to History</Link>
      </div>
    );
  }

  const chartData = result.wavelengthData.map((wl, i) => ({
    wavelength: wl,
    intensity: result.intensityData[i],
  }));

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      {/* Actions */}
      <div className="flex items-center justify-between gap-3 flex-wrap print:hidden">
        <Link to={`/analysis/${id}`} className="flex items-center gap-2 text-slate-400 hover:text-white text-sm transition-colors">
          <ArrowLeft size={16} /> Back to Analysis
        </Link>
        <button
          onClick={handlePrint}
          className="bg-green-500 hover:bg-green-600 text-white px-5 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors"
        >
          <Printer size={16} /> Download / Print Report
        </button>
      </div>

      {/* Report Body */}
      <div ref={printRef} className="bg-[#1e293b] border border-slate-700 rounded-xl p-8 space-y-8 print:bg-white print:text-black">
        {/* Report Header */}
        <div className="border-b border-slate-700 pb-6 print:border-gray-300">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-xl font-bold text-white print:text-black">AI-Based Spectral Impurity Detection</h1>
              <p className="text-slate-400 text-sm print:text-gray-500">Quality Assessment Report</p>
            </div>
            <div className="text-right text-xs text-slate-400 print:text-gray-500">
              <p>Report ID: {id}</p>
              <p>Generated: {new Date(result.createdAt).toLocaleDateString()}</p>
            </div>
          </div>
        </div>

        {/* Sample Info */}
        <div>
          <h2 className="text-base font-semibold text-white print:text-black mb-3">Sample Information</h2>
          <div className="grid grid-cols-2 gap-3 text-sm">
            {[
              { label: 'Sample Name', value: result.sampleName },
              { label: 'Sample ID', value: result.sampleId },
              { label: 'Material Type', value: result.materialType },
              { label: 'Analysis Date', value: new Date(result.createdAt).toLocaleString() },
              { label: 'CSV File', value: result.fileName },
              { label: 'Description', value: result.description || '—' },
            ].map((item) => (
              <div key={item.label} className="bg-slate-800/60 rounded-lg p-3 print:bg-gray-100">
                <p className="text-slate-400 text-xs print:text-gray-500">{item.label}</p>
                <p className="text-white font-medium mt-0.5 print:text-black">{item.value}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Quality Summary */}
        <div>
          <h2 className="text-base font-semibold text-white print:text-black mb-3">Quality Summary</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center text-sm">
            {[
              { label: 'Quality Score', value: `${result.qualityScore}%`, color: 'text-green-400' },
              { label: 'Purity', value: `${result.purityPercentage}%`, color: 'text-blue-400' },
              { label: 'Impurity', value: `${result.impurityPercentage}%`, color: 'text-red-400' },
              { label: 'Confidence', value: `${result.confidenceScore}%`, color: 'text-yellow-400' },
            ].map((card) => (
              <div key={card.label} className="bg-slate-800/60 rounded-lg p-4 print:bg-gray-100">
                <p className="text-slate-400 text-xs print:text-gray-500">{card.label}</p>
                <p className={`text-2xl font-bold ${card.color} print:text-black`}>{card.value}</p>
              </div>
            ))}
          </div>
          <div className="mt-3 bg-slate-800/60 rounded-lg px-4 py-3 print:bg-gray-100">
            <p className="text-slate-400 text-xs">Classification</p>
            <p className="text-lg font-bold text-green-400 print:text-black">{result.qualityLabel}</p>
          </div>
        </div>

        {/* Chart */}
        <div>
          <h2 className="text-base font-semibold text-white print:text-black mb-3">Spectral Graph</h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="wavelength" stroke="#94a3b8" fontSize={10} />
                <YAxis stroke="#94a3b8" fontSize={10} />
                <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: 8, color: '#fff', fontSize: 11 }} />
                <Line type="monotone" dataKey="intensity" stroke="#22c55e" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Detected Impurities */}
        <div>
          <h2 className="text-base font-semibold text-white print:text-black mb-3">Detected Impurities</h2>
          {result.detectedImpurities.length === 0 ? (
            <p className="text-green-400 text-sm">✓ No impurities detected in this sample.</p>
          ) : (
            <div className="space-y-2">
              {result.detectedImpurities.map((imp, i) => (
                <div key={i} className="bg-slate-800/60 rounded-lg p-3 flex items-center justify-between gap-3 print:bg-gray-100">
                  <div>
                    <p className="text-white text-sm font-medium print:text-black">{imp.name}</p>
                    <p className="text-slate-400 text-xs">{imp.wavelengthStart}–{imp.wavelengthEnd} nm</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-400">Confidence: <span className="text-white font-semibold print:text-black">{imp.confidence}%</span></p>
                    <p className="text-xs text-slate-400">Severity: <span className="text-red-400 font-semibold">{imp.severity}</span></p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recommendations */}
        <div>
          <h2 className="text-base font-semibold text-white print:text-black mb-3">AI Recommendations</h2>
          <ul className="space-y-2">
            {result.recommendations.map((rec, i) => (
              <li key={i} className="flex items-start gap-2 text-slate-300 text-sm print:text-black">
                <span className="text-green-400">•</span> {rec}
              </li>
            ))}
          </ul>
        </div>

        {/* Footer */}
        <div className="border-t border-slate-700 pt-4 text-xs text-slate-500 text-center print:border-gray-300">
          AI-Based Spectral Impurity Detection &amp; Quality Assessment System — Final Year Engineering Project
        </div>
      </div>
    </div>
  );
}
