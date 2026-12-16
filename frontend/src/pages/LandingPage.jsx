import { Link } from 'react-router-dom';
import { BarChart2, Zap, Shield, TrendingUp, ChevronRight } from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#0f172a] text-white font-sans">
      {/* Navbar */}
      <nav className="border-b border-slate-800 px-8 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-green-500 flex items-center justify-center">
            <BarChart2 size={16} className="text-white" />
          </div>
          <span className="font-bold text-lg">Spectra AI</span>
        </div>
        <Link
          to="/dashboard"
          className="bg-green-500 hover:bg-green-600 text-white px-5 py-2 rounded-lg text-sm font-medium transition-colors"
        >
          Open Dashboard
        </Link>
      </nav>

      {/* Hero */}
      <section className="text-center py-28 px-6 max-w-4xl mx-auto">
        <span className="inline-block bg-green-500/10 text-green-400 text-xs font-semibold px-3 py-1 rounded-full border border-green-500/30 mb-5">
          Final Year Engineering Project
        </span>
        <h1 className="text-4xl md:text-6xl font-extrabold leading-tight mb-6">
          AI-Based Spectral <span className="text-green-400">Impurity Detection</span> &amp; Quality Assessment
        </h1>
        <p className="text-slate-400 text-lg max-w-2xl mx-auto mb-10">
          Upload spectral/hyperspectral data, run AI-powered impurity detection, and get detailed quality assessments with confidence scores and actionable recommendations.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            to="/dashboard"
            className="bg-green-500 hover:bg-green-600 text-white px-8 py-3 rounded-xl text-base font-semibold transition-all flex items-center gap-2 justify-center"
          >
            Get Started <ChevronRight size={18} />
          </Link>
          <Link
            to="/upload"
            className="border border-slate-600 hover:border-green-500 text-slate-300 hover:text-green-400 px-8 py-3 rounded-xl text-base font-semibold transition-all"
          >
            Upload Sample
          </Link>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-5xl mx-auto px-6 pb-24">
        <h2 className="text-2xl font-bold text-center mb-12 text-white">Key Features</h2>
        <div className="grid md:grid-cols-3 gap-6">
          {[
            { icon: <BarChart2 size={24} className="text-green-400" />, title: 'Spectral Analysis', desc: 'Visualize wavelength vs intensity graphs with anomaly highlighting.' },
            { icon: <Zap size={24} className="text-blue-400" />, title: 'AI Impurity Detection', desc: 'Detect spectral anomalies automatically using our AI engine.' },
            { icon: <Shield size={24} className="text-purple-400" />, title: 'Quality Scoring', desc: 'Get Excellent, Good, Moderate, Poor, or Critical quality classification.' },
            { icon: <TrendingUp size={24} className="text-yellow-400" />, title: 'Confidence Scores', desc: 'Every result comes with a confidence percentage for reliability.' },
            { icon: <BarChart2 size={24} className="text-red-400" />, title: 'Analysis History', desc: 'Track all past analyses with filtering, search, and pagination.' },
            { icon: <Shield size={24} className="text-green-400" />, title: 'Report Export', desc: 'Generate and download professional PDF-style analysis reports.' },
          ].map((f) => (
            <div key={f.title} className="bg-[#1e293b] border border-slate-700 rounded-xl p-6 hover:border-green-500/40 transition-colors">
              <div className="mb-3">{f.icon}</div>
              <h3 className="font-semibold text-white mb-2">{f.title}</h3>
              <p className="text-slate-400 text-sm">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-slate-800 py-6 text-center text-slate-500 text-sm">
        AI-Based Spectral Impurity Detection &amp; Quality Assessment System &mdash; Final Year Project
      </footer>
    </div>
  );
}
