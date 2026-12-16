import { useEffect, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts';
import { TrendingUp, FlaskConical, AlertTriangle, Award } from 'lucide-react';
import { Link } from 'react-router-dom';

const statusColor = {
  Excellent: 'bg-green-500/20 text-green-400',
  Good: 'bg-blue-500/20 text-blue-400',
  Moderate: 'bg-yellow-500/20 text-yellow-400',
  Poor: 'bg-orange-500/20 text-orange-400',
  Critical: 'bg-red-500/20 text-red-400',
};

const qualityColors = {
  Excellent: '#22c55e', Good: '#3b82f6', Moderate: '#f59e0b', Poor: '#f97316', Critical: '#ef4444',
};

const StatCard = ({ icon, label, value, color, sub }) => (
  <div className="bg-[#1e293b] border border-slate-700 rounded-xl p-6 flex items-start gap-4">
    <div className={`p-3 rounded-lg ${color}`}>{icon}</div>
    <div>
      <p className="text-slate-400 text-sm font-medium">{label}</p>
      <p className="text-3xl font-bold text-white mt-1">{value}</p>
      {sub && <p className="text-slate-500 text-xs mt-1">{sub}</p>}
    </div>
  </div>
);

export default function Dashboard() {
  const [analyses, setAnalyses] = useState([]);

  useEffect(() => {
    const stored = JSON.parse(localStorage.getItem('spectral_analyses') || '[]');
    setAnalyses(stored);
  }, []);

  // Compute stats
  const totalAnalyses = analyses.length;
  const totalImpurities = analyses.reduce((sum, a) => sum + (a.impuritiesCount || 0), 0);
  const avgQuality = totalAnalyses > 0
    ? Math.round(analyses.reduce((sum, a) => sum + a.qualityScore, 0) / totalAnalyses)
    : 0;

  // Build bar chart — last 7 analyses by date
  const barData = [...analyses].slice(0, 7).reverse().map((a, i) => ({
    name: `#${i + 1}`,
    quality: a.qualityScore,
    purity: a.purityPercentage,
  }));

  // Build pie chart — quality distribution
  const qualityGroups = {};
  analyses.forEach((a) => {
    qualityGroups[a.qualityLabel] = (qualityGroups[a.qualityLabel] || 0) + 1;
  });
  const pieData = Object.entries(qualityGroups).map(([name, value]) => ({ name, value, color: qualityColors[name] || '#64748b' }));

  const recent = analyses.slice(0, 5);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">AI Spectral Analysis Dashboard</h1>
          <p className="text-slate-400 text-sm mt-1">Showing your actual analysis results</p>
        </div>
        <Link to="/upload" className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
          + Upload New Sample
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard icon={<FlaskConical size={20} className="text-blue-400" />} label="Total Samples" value={totalAnalyses} color="bg-blue-500/10" sub="Uploaded & analysed" />
        <StatCard icon={<TrendingUp size={20} className="text-green-400" />} label="Analyses Run" value={totalAnalyses} color="bg-green-500/10" sub="Completed" />
        <StatCard icon={<AlertTriangle size={20} className="text-red-400" />} label="Impurities Detected" value={totalImpurities} color="bg-red-500/10" sub="Across all analyses" />
        <StatCard icon={<Award size={20} className="text-yellow-400" />} label="Avg Quality Score" value={totalAnalyses > 0 ? `${avgQuality}%` : '—'} color="bg-yellow-500/10" sub="Average across samples" />
      </div>

      {totalAnalyses === 0 ? (
        /* Empty state */
        <div className="flex flex-col items-center justify-center bg-[#1e293b] border border-slate-700 rounded-xl py-20 gap-4 text-center">
          <FlaskConical size={48} className="text-slate-600" />
          <div>
            <p className="text-white text-lg font-semibold">No analyses yet</p>
            <p className="text-slate-400 text-sm mt-1">Upload a CSV sample to get started.</p>
          </div>
          <Link to="/upload" className="bg-green-500 hover:bg-green-600 text-white px-6 py-2.5 rounded-lg font-medium transition-colors mt-2">
            Upload First Sample
          </Link>
        </div>
      ) : (
        <>
          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2 bg-[#1e293b] border border-slate-700 rounded-xl p-6">
              <h2 className="text-base font-semibold text-white mb-4">Quality & Purity — Recent Analyses</h2>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={barData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                  <YAxis stroke="#94a3b8" fontSize={12} domain={[0, 100]} />
                  <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', color: '#f8fafc', borderRadius: '8px' }} />
                  <Bar dataKey="quality" name="Quality %" fill="#22c55e" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="purity" name="Purity %" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="bg-[#1e293b] border border-slate-700 rounded-xl p-6">
              <h2 className="text-base font-semibold text-white mb-4">Quality Distribution</h2>
              {pieData.length > 0 ? (
                <ResponsiveContainer width="100%" height={240}>
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value" paddingAngle={3}>
                      {pieData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                    </Pie>
                    <Legend iconType="circle" iconSize={10} formatter={(v) => <span style={{ color: '#94a3b8', fontSize: 12 }}>{v}</span>} />
                    <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: 8, color: '#fff' }} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-slate-500 text-sm">No data yet.</p>
              )}
            </div>
          </div>

          {/* Recent Analyses Table */}
          <div className="bg-[#1e293b] border border-slate-700 rounded-xl p-6">
            <h2 className="text-base font-semibold text-white mb-4">Recent Analyses</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-slate-400 border-b border-slate-700">
                    <th className="pb-3 text-left font-medium">Sample ID</th>
                    <th className="pb-3 text-left font-medium">Sample Name</th>
                    <th className="pb-3 text-left font-medium">Date</th>
                    <th className="pb-3 text-left font-medium">Quality</th>
                    <th className="pb-3 text-left font-medium">Status</th>
                    <th className="pb-3 text-left font-medium">Impurities</th>
                    <th className="pb-3 text-left font-medium">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map((row) => (
                    <tr key={row.id} className="border-b border-slate-800 hover:bg-slate-800/40 transition-colors">
                      <td className="py-3 font-mono text-green-400 font-semibold">{row.sampleId}</td>
                      <td className="py-3 text-white">{row.sampleName}</td>
                      <td className="py-3 text-slate-400">{new Date(row.createdAt).toLocaleDateString()}</td>
                      <td className="py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-16 h-1.5 bg-slate-700 rounded-full overflow-hidden">
                            <div className="h-full bg-green-500 rounded-full" style={{ width: `${row.qualityScore}%` }} />
                          </div>
                          <span className="text-white text-xs">{row.qualityScore}%</span>
                        </div>
                      </td>
                      <td className="py-3">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${statusColor[row.qualityLabel] || 'bg-slate-600 text-slate-300'}`}>
                          {row.qualityLabel}
                        </span>
                      </td>
                      <td className="py-3 text-slate-400">{row.impuritiesCount > 0 ? `${row.impuritiesCount} detected` : 'None'}</td>
                      <td className="py-3">
                        <Link to={`/analysis/${row.id}`} className="text-xs bg-blue-500/20 text-blue-400 px-2.5 py-1 rounded hover:bg-blue-500/40 transition-colors">
                          View
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
