import { useParams, Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  ReferenceLine
} from 'recharts';
import { CheckCircle, AlertTriangle, XCircle, Award, BarChart2, FileText } from 'lucide-react';

const qualityColor = {
  Excellent: { text: 'text-green-400', bg: 'bg-green-500/20 border-green-500/30' },
  Good: { text: 'text-blue-400', bg: 'bg-blue-500/20 border-blue-500/30' },
  Moderate: { text: 'text-yellow-400', bg: 'bg-yellow-500/20 border-yellow-500/30' },
  Poor: { text: 'text-orange-400', bg: 'bg-orange-500/20 border-orange-500/30' },
  Critical: { text: 'text-red-400', bg: 'bg-red-500/20 border-red-500/30' },
};

const severityIcon = { Critical: <XCircle size={14} className="text-red-400" />, High: <AlertTriangle size={14} className="text-orange-400" />, Medium: <AlertTriangle size={14} className="text-yellow-400" /> };

export default function AnalysisPage() {
  const { id } = useParams();
  const [result, setResult] = useState(null);

  useEffect(() => {
    const stored = localStorage.getItem(`analysis_${id}`);
    if (stored) setResult(JSON.parse(stored));
  }, [id]);

  if (!result) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4 text-slate-400">
        <BarChart2 size={40} />
        <p className="text-lg">Analysis not found.</p>
        <Link to="/upload" className="text-green-400 hover:underline text-sm">Upload a new sample</Link>
      </div>
    );
  }

  const chartData = result.wavelengthData.map((wl, i) => ({
    wavelength: wl,
    intensity: result.intensityData[i],
  }));

  const qc = qualityColor[result.qualityLabel] || qualityColor.Moderate;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-white">Analysis Result</h1>
          <p className="text-slate-400 text-sm mt-1">{result.sampleName} — {result.sampleId}</p>
        </div>
        <div className="flex gap-3">
          <Link to="/upload" className="border border-slate-600 hover:border-green-500 text-slate-300 hover:text-green-400 px-4 py-2 rounded-lg text-sm transition-colors">
            + New Analysis
          </Link>
          <Link to={`/report/${id}`} className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors">
            <FileText size={16} /> View Report
          </Link>
        </div>
      </div>

      {/* Score Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Quality Score', value: `${result.qualityScore}%`, color: 'text-green-400' },
          { label: 'Purity', value: `${result.purityPercentage}%`, color: 'text-blue-400' },
          { label: 'Impurity', value: `${result.impurityPercentage}%`, color: 'text-red-400' },
          { label: 'Confidence', value: `${result.confidenceScore}%`, color: 'text-yellow-400' },
        ].map((card) => (
          <div key={card.label} className="bg-[#1e293b] border border-slate-700 rounded-xl p-5 text-center">
            <p className="text-slate-400 text-xs font-medium mb-2">{card.label}</p>
            <p className={`text-3xl font-bold ${card.color}`}>{card.value}</p>
          </div>
        ))}
      </div>

      {/* Quality Badge */}
      <div className={`border rounded-xl p-4 flex items-center gap-4 ${qc.bg}`}>
        <Award size={28} className={qc.text} />
        <div>
          <p className="text-slate-300 text-sm">Quality Classification</p>
          <p className={`text-xl font-bold ${qc.text}`}>{result.qualityLabel}</p>
        </div>
      </div>

      {/* Spectral Chart */}
      <div className="bg-[#1e293b] border border-slate-700 rounded-xl p-6">
        <h2 className="text-base font-semibold text-white mb-4">Spectral Line Chart — Wavelength vs Intensity</h2>
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
            <XAxis dataKey="wavelength" stroke="#94a3b8" fontSize={11} label={{ value: 'Wavelength (nm)', position: 'insideBottom', offset: -4, fill: '#94a3b8', fontSize: 11 }} height={40} />
            <YAxis stroke="#94a3b8" fontSize={11} label={{ value: 'Intensity', angle: -90, position: 'insideLeft', fill: '#94a3b8', fontSize: 11 }} />
            <Tooltip
              contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: 8, color: '#f8fafc', fontSize: 12 }}
              formatter={(v) => [v, 'Intensity']}
              labelFormatter={(v) => `Wavelength: ${v} nm`}
            />
            {result.detectedImpurities.map((imp, i) => (
              <ReferenceLine
                key={i}
                x={imp.wavelength ?? imp.wavelengthStart}
                stroke="#ef4444"
                strokeWidth={2}
                strokeDasharray="6 4"
                label={{
                  value: '⚠',
                  fill: '#ef4444',
                  fontSize: 14
                }}
              />
            ))}
            <Line type="monotone" dataKey="intensity" stroke="#22c55e" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
        {result.detectedImpurities.length > 0 && (
          <p className="text-xs text-red-400 mt-2">⚠ Red dashed lines indicate detected anomaly regions.</p>
        )}
      </div>

      {/* Detected Impurities */}
      {result.detectedImpurities.length > 0 ? (
        <div className="bg-[#1e293b] border border-slate-700 rounded-xl p-6">
          <h2 className="text-base font-semibold text-white mb-4">Detected Anomalies / Impurities</h2>
          <div className="space-y-3">
            {result.detectedImpurities.map((imp, i) => (
              <div key={i} className="flex items-start gap-3 bg-slate-800 rounded-lg p-4 border border-slate-700">
                {severityIcon[imp.severity] || severityIcon.Medium}
                <div className="flex-1">
                  <p className="text-white text-sm font-medium">{imp.name}</p>
                  <p className="text-slate-400 text-xs mt-0.5">Wavelength: {imp.wavelength ?? imp.wavelengthStart} nm</p>
                </div>
                <div className="text-right">
                  <span className="text-xs text-slate-400">Confidence</span>
                  <p className="text-white font-bold text-sm">{imp.confidence}%</p>
                </div>
                <span className={`px-2 py-1 rounded text-xs font-semibold ${imp.severity === 'Critical' ? 'bg-red-500/20 text-red-400' :
                    imp.severity === 'High' ? 'bg-orange-500/20 text-orange-400' :
                      'bg-yellow-500/20 text-yellow-400'
                  }`}>{imp.severity}</span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-3 bg-green-500/10 border border-green-500/30 rounded-xl p-5 text-green-400">
          <CheckCircle size={24} />
          <div>
            <p className="font-semibold">No Impurities Detected</p>
            <p className="text-sm text-green-400/70">The sample passed all spectral quality checks.</p>
          </div>
        </div>
      )}

      {/* Recommendations */}
      <div className="bg-[#1e293b] border border-slate-700 rounded-xl p-6">
        <h2 className="text-base font-semibold text-white mb-3">AI Recommendations</h2>
        <ul className="space-y-2">
          {result.recommendations.map((rec, i) => (
            <li key={i} className="flex items-start gap-2 text-slate-300 text-sm">
              <span className="text-green-400 mt-0.5">•</span> {rec}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
