import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, Trash2, Eye, FlaskConical } from 'lucide-react';

const statusColor = {
  Excellent: 'bg-green-500/20 text-green-400',
  Good: 'bg-blue-500/20 text-blue-400',
  Moderate: 'bg-yellow-500/20 text-yellow-400',
  Poor: 'bg-orange-500/20 text-orange-400',
  Critical: 'bg-red-500/20 text-red-400',
};

export default function AnalysisHistoryPage() {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  const [data, setData] = useState([]);
  const [page, setPage] = useState(1);
  const perPage = 8;

  useEffect(() => {
    const stored = JSON.parse(localStorage.getItem('spectral_analyses') || '[]');
    setData(stored);
  }, []);

  const filtered = data.filter((row) => {
    const matchSearch =
      row.sampleName.toLowerCase().includes(search.toLowerCase()) ||
      row.sampleId.toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === 'All' || row.qualityLabel === filter;
    return matchSearch && matchFilter;
  });

  const paginated = filtered.slice((page - 1) * perPage, page * perPage);
  const totalPages = Math.ceil(filtered.length / perPage);

  const handleDelete = (id) => {
    // Remove from master list
    const updated = data.filter((r) => r.id !== id);
    setData(updated);
    localStorage.setItem('spectral_analyses', JSON.stringify(updated));
    // Remove individual record too
    localStorage.removeItem(`analysis_${id}`);
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-white">Analysis History</h1>
        <p className="text-slate-400 text-sm mt-1">All your spectral analyses — searchable, filterable, deletable.</p>
      </div>

      {data.length === 0 ? (
        <div className="flex flex-col items-center justify-center bg-[#1e293b] border border-slate-700 rounded-xl py-20 gap-4 text-center">
          <FlaskConical size={48} className="text-slate-600" />
          <div>
            <p className="text-white text-lg font-semibold">No analyses yet</p>
            <p className="text-slate-400 text-sm mt-1">Upload a CSV sample to see your history here.</p>
          </div>
          <Link to="/upload" className="bg-green-500 hover:bg-green-600 text-white px-6 py-2.5 rounded-lg font-medium transition-colors mt-2">
            Upload First Sample
          </Link>
        </div>
      ) : (
        <>
          {/* Search + Filter */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3 top-2.5 text-slate-500" />
              <input
                className="w-full bg-[#1e293b] border border-slate-700 rounded-lg pl-9 pr-3 py-2 text-white text-sm outline-none focus:border-green-500 transition-colors"
                placeholder="Search by name or ID…"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              />
            </div>
            <select
              className="bg-[#1e293b] border border-slate-700 rounded-lg px-3 py-2 text-slate-300 text-sm outline-none focus:border-green-500"
              value={filter}
              onChange={(e) => { setFilter(e.target.value); setPage(1); }}
            >
              {['All', 'Excellent', 'Good', 'Moderate', 'Poor', 'Critical'].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          {/* Table */}
          <div className="bg-[#1e293b] border border-slate-700 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-800/60">
                  <tr className="text-slate-400">
                    {['Sample ID', 'Sample Name', 'Material', 'Date', 'Quality', 'Purity', 'Status', 'Impurities', 'Actions'].map((h) => (
                      <th key={h} className="px-4 py-3 text-left font-medium text-xs uppercase tracking-wide">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {paginated.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="text-center text-slate-500 py-12">No matching records.</td>
                    </tr>
                  ) : (
                    paginated.map((row) => (
                      <tr key={row.id} className="border-t border-slate-800 hover:bg-slate-800/40 transition-colors">
                        <td className="px-4 py-3 font-mono text-green-400 font-semibold">{row.sampleId}</td>
                        <td className="px-4 py-3 text-white">{row.sampleName}</td>
                        <td className="px-4 py-3 text-slate-400">{row.materialType}</td>
                        <td className="px-4 py-3 text-slate-400 text-xs">{new Date(row.createdAt).toLocaleDateString()}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className="w-14 h-1.5 bg-slate-700 rounded-full overflow-hidden">
                              <div className="h-full bg-green-500 rounded-full" style={{ width: `${row.qualityScore}%` }} />
                            </div>
                            <span className="text-white text-xs">{row.qualityScore}%</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-slate-300 text-xs">{row.purityPercentage}%</td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-1 rounded-full text-xs font-semibold ${statusColor[row.qualityLabel] || 'bg-slate-600 text-slate-300'}`}>
                            {row.qualityLabel}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-slate-400 text-xs">{row.impuritiesCount > 0 ? `${row.impuritiesCount} found` : 'None'}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <Link to={`/analysis/${row.id}`} className="p-1.5 rounded-lg bg-blue-500/20 text-blue-400 hover:bg-blue-500/40 transition-colors">
                              <Eye size={14} />
                            </Link>
                            <button onClick={() => handleDelete(row.id)} className="p-1.5 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/40 transition-colors">
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-slate-700">
                <p className="text-xs text-slate-500">
                  Showing {(page - 1) * perPage + 1}–{Math.min(page * perPage, filtered.length)} of {filtered.length}
                </p>
                <div className="flex gap-2">
                  <button disabled={page === 1} onClick={() => setPage(page - 1)} className="px-3 py-1 rounded bg-slate-700 text-sm text-slate-300 disabled:opacity-40 hover:bg-slate-600 transition-colors">Prev</button>
                  <button disabled={page === totalPages} onClick={() => setPage(page + 1)} className="px-3 py-1 rounded bg-slate-700 text-sm text-slate-300 disabled:opacity-40 hover:bg-slate-600 transition-colors">Next</button>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
