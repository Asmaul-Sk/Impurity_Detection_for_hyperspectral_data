import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, FileText, X, CheckCircle, AlertCircle, Loader, Cpu, FlaskConical } from 'lucide-react';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';
const ML_URL = 'http://localhost:5001';
// ─── Demo AI Analysis (runs entirely in the browser — no backend needed) ────
function runDemoAnalysis(csvText) {
  const rawLines = csvText.trim().split('\n');
  if (rawLines.length < 2) throw new Error('CSV file is empty or has no data rows.');

  // Parse header — support both comma and semicolon delimiters
  const delimiter = rawLines[0].includes(';') ? ';' : ',';
  const headers = rawLines[0].split(delimiter).map((h) => h.trim().toLowerCase().replace(/['"]/g, ''));

  // Try to find wavelength/intensity columns by name, else use first two numeric columns
  let wlIdx = headers.findIndex((h) => h.includes('wavelength') || h.includes('wave') || h.includes('nm'));
  let inIdx = headers.findIndex((h) => h.includes('intensity') || h.includes('absorbance') || h.includes('value') || h.includes('signal'));

  // If named columns not found, find first two columns with numeric values
  if (wlIdx === -1 || inIdx === -1) {
    const sample = rawLines[1].split(delimiter);
    const numericCols = [];
    sample.forEach((val, i) => {
      if (!isNaN(parseFloat(val.trim()))) numericCols.push(i);
    });
    if (numericCols.length >= 2) {
      wlIdx = numericCols[0];
      inIdx = numericCols[1];
    } else {
      throw new Error('Could not find two numeric columns. Please use a CSV with "wavelength" and "intensity" columns.');
    }
  }

  const data = [];
  for (let i = 1; i < rawLines.length; i++) {
    const parts = rawLines[i].split(delimiter);
    if (parts.length <= Math.max(wlIdx, inIdx)) continue;
    const wl = parseFloat(parts[wlIdx]);
    const intensity = parseFloat(parts[inIdx]);
    if (!isNaN(wl) && !isNaN(intensity)) data.push({ wavelength: wl, intensity });
  }

  if (data.length === 0) throw new Error('No valid numeric data rows found in CSV.');

  // Normalize
  const maxI = Math.max(...data.map((d) => d.intensity));
  const normalised = data.map((d) => ({ ...d, intensity: d.intensity / maxI }));

  // Mean + std
  const mean = normalised.reduce((s, d) => s + d.intensity, 0) / normalised.length;
  const std = Math.sqrt(normalised.reduce((s, d) => s + Math.pow(d.intensity - mean, 2), 0) / normalised.length);
  const threshold = mean + 2 * std;

  const detectedImpurities = [];
  normalised.forEach((d) => {
    if (d.intensity > threshold) {
      detectedImpurities.push({
        name: `Anomalous Peak`,
        wavelengthStart: d.wavelength - 5,
        wavelengthEnd: d.wavelength + 5,
        confidence: Math.round(70 + Math.random() * 25),
        severity: d.intensity > threshold + std ? 'Critical' : d.intensity > threshold + std / 2 ? 'High' : 'Medium',
      });
    }
  });

  const purityPercentage = Math.max(55, Math.round(100 - detectedImpurities.length * 4));
  const qualityScore = Math.max(50, Math.round(purityPercentage * 0.95 + Math.random() * 5));
  const confidenceScore = Math.round(85 + Math.random() * 10);
  const impurityPercentage = 100 - purityPercentage;

  let qualityLabel = 'Excellent';
  if (qualityScore < 60) qualityLabel = 'Critical';
  else if (qualityScore < 70) qualityLabel = 'Poor';
  else if (qualityScore < 80) qualityLabel = 'Moderate';
  else if (qualityScore < 90) qualityLabel = 'Good';

  const recommendations = [];
  if (qualityScore >= 90) recommendations.push('Sample quality is excellent. Approved for use.');
  else if (qualityScore >= 80) {
    recommendations.push('Sample quality is good.');
    recommendations.push('Minor anomalies detected. Further verification recommended.');
  } else if (qualityScore >= 70) {
    recommendations.push('Moderate impurity levels detected.');
    recommendations.push('Laboratory chemical verification is recommended.');
  } else {
    recommendations.push('High impurity levels detected. Sample quality is critical.');
    recommendations.push('Reject sample or perform deep chemical analysis immediately.');
  }

  return {
    wavelengthData: normalised.map((d) => d.wavelength),
    intensityData: normalised.map((d) => parseFloat(d.intensity.toFixed(4))),
    qualityScore,
    qualityLabel,
    purityPercentage,
    impurityPercentage,
    confidenceScore,
    detectedImpurities,
    recommendations,
  };
}

export default function UploadSamplePage() {
  const navigate = useNavigate();
  const fileRef = useRef(null);

  const [form, setForm] = useState({ sampleName: '', sampleId: '', materialType: '', description: '' });
  const [file, setFile] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle'); // idle | analysing | done | error
  const [errorMsg, setErrorMsg] = useState('');
  const [result, setResult] = useState(null);
  const [engine, setEngine] = useState(null); // 'python-ml' | 'browser-fallback'

  const validate = () => {
    const e = {};
    if (!form.sampleName.trim()) e.sampleName = 'Sample name is required.';
    if (!form.sampleId.trim()) e.sampleId = 'Sample ID is required.';
    if (!form.materialType.trim()) e.materialType = 'Material type is required.';
    if (!file) e.file = 'Please upload a CSV file.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleFile = (f) => {
    if (!f) return;
    if (!f.name.endsWith('.csv')) {
      setErrors((prev) => ({ ...prev, file: 'Only .csv files are allowed.' }));
      return;
    }
    setFile(f);
    setErrors((prev) => ({ ...prev, file: undefined }));
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    handleFile(e.dataTransfer.files[0]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setStatus('analysing');
    setErrorMsg('');
    setEngine(null);

    try {
      const text = await file.text();
      let analysisResult;
      let usedEngine = 'python-ml';

      // ── Try Python ML backend first ────────────────────────────────────────
      
       try {
          const response = await fetch(`${ML_URL}/analyze/csv`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              csvText: text,
            }),
          });

          const data = await response.json();

          if (!response.ok || !data.success) {
            throw new Error(data.error || 'ML analysis failed');
          }

          analysisResult = data.result;
          usedEngine = 'python-ml';

        } catch (err) {
          console.error('[Analysis] ML service error:', err);
          throw new Error(
            'Python ML service is not available. Please start app.py on port 5001.'
          );
        }

      const analysisId = analysisResult.id || `ANALYSIS-${Date.now()}`;
      const fullResult = {
        id: analysisId,
        ...form,
        fileName: file.name,
        createdAt: analysisResult.createdAt || new Date().toISOString(),
        engine: usedEngine,
        ...analysisResult,
      };

      setEngine(usedEngine);

      // Save individually for AnalysisPage / ReportPage
      localStorage.setItem(`analysis_${analysisId}`, JSON.stringify(fullResult));

      // Also add to master list so Dashboard & History can read all analyses
      const existing = JSON.parse(localStorage.getItem('spectral_analyses') || '[]');
      existing.unshift({
        id: analysisId,
        sampleName: fullResult.sampleName,
        sampleId: fullResult.sampleId,
        materialType: fullResult.materialType,
        fileName: fullResult.fileName,
        createdAt: fullResult.createdAt,
        qualityScore: fullResult.qualityScore,
        qualityLabel: fullResult.qualityLabel,
        purityPercentage: fullResult.purityPercentage,
        impurityPercentage: fullResult.impurityPercentage,
        confidenceScore: fullResult.confidenceScore,
        impuritiesCount: fullResult.detectedImpurities.length,
        engine: usedEngine,
      });
      localStorage.setItem('spectral_analyses', JSON.stringify(existing));

      setResult(fullResult);
      setStatus('done');
    } catch (err) {
      setStatus('error');
      setErrorMsg(err.message || 'Analysis failed. Please check your CSV file.');
    }
  };

  if (status === 'done' && result) {
    navigate(`/analysis/${result.id}`);
    return null;
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Upload Spectral Sample</h1>
        <p className="text-slate-400 text-sm mt-1">Upload a CSV file with wavelength and intensity data for AI analysis.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">

        {/* ML Engine Info Banner */}
        <div >
          
          <div className="flex-1">
           
          </div>
          <Cpu size={16} className="text-blue-400/50" />
        </div>

        {/* Sample Info */}
        <div className="bg-[#1e293b] border border-slate-700 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-white">Sample Information</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-300 text-sm mb-1">Sample Name *</label>
              <input
                className={`w-full bg-slate-800 border rounded-lg px-3 py-2 text-white text-sm outline-none focus:border-green-500 transition-colors ${errors.sampleName ? 'border-red-500' : 'border-slate-600'}`}
                placeholder="e.g. Sodium Chloride"
                value={form.sampleName}
                onChange={(e) => setForm({ ...form, sampleName: e.target.value })}
              />
              {errors.sampleName && <p className="text-red-400 text-xs mt-1">{errors.sampleName}</p>}
            </div>

            <div>
              <label className="block text-slate-300 text-sm mb-1">Sample ID *</label>
              <input
                className={`w-full bg-slate-800 border rounded-lg px-3 py-2 text-white text-sm outline-none focus:border-green-500 transition-colors ${errors.sampleId ? 'border-red-500' : 'border-slate-600'}`}
                placeholder="e.g. S-001"
                value={form.sampleId}
                onChange={(e) => setForm({ ...form, sampleId: e.target.value })}
              />
              {errors.sampleId && <p className="text-red-400 text-xs mt-1">{errors.sampleId}</p>}
            </div>

            <div>
              <label className="block text-slate-300 text-sm mb-1">Material / Product Type *</label>
              <input
                className={`w-full bg-slate-800 border rounded-lg px-3 py-2 text-white text-sm outline-none focus:border-green-500 transition-colors ${errors.materialType ? 'border-red-500' : 'border-slate-600'}`}
                placeholder="e.g. Chemical, Food, Pharmaceutical"
                value={form.materialType}
                onChange={(e) => setForm({ ...form, materialType: e.target.value })}
              />
              {errors.materialType && <p className="text-red-400 text-xs mt-1">{errors.materialType}</p>}
            </div>

            <div>
              <label className="block text-slate-300 text-sm mb-1">Description</label>
              <input
                className="w-full bg-slate-800 border border-slate-600 rounded-lg px-3 py-2 text-white text-sm outline-none focus:border-green-500 transition-colors"
                placeholder="Optional description"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
          </div>
        </div>

        {/* CSV Upload */}
        <div className="bg-[#1e293b] border border-slate-700 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-white">CSV Data File</h2>
          <p className="text-xs text-slate-400">
            
            <code className="bg-slate-700 px-1 py-0.5 rounded">sampleWavelength</code>,
            <code className="bg-slate-700 px-1 py-0.5 rounded">sampleIntensity</code>,
            <code className="bg-slate-700 px-1 py-0.5 rounded">pureWavelength</code>,
            <code className="bg-slate-700 px-1 py-0.5 rounded">pureIntensity</code>
          </p>

          <div
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            onClick={() => fileRef.current.click()}
            className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-all ${dragOver ? 'border-green-400 bg-green-500/10' : errors.file ? 'border-red-500' : 'border-slate-600 hover:border-green-500/60 hover:bg-slate-800/50'}`}
          >
            <input ref={fileRef} type="file" accept=".csv" className="hidden" onChange={(e) => handleFile(e.target.files[0])} />
            {file ? (
              <div className="flex flex-col items-center gap-2">
                <CheckCircle size={36} className="text-green-400" />
                <p className="text-white font-medium">{file.name}</p>
                <p className="text-slate-400 text-xs">{(file.size / 1024).toFixed(1)} KB</p>
                <button type="button" onClick={(e) => { e.stopPropagation(); setFile(null); }} className="flex items-center gap-1 text-red-400 text-xs hover:underline mt-1">
                  <X size={12} /> Remove
                </button>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3">
                <Upload size={36} className="text-slate-500" />
                <div>
                  <p className="text-white font-medium">Drop your CSV here or click to browse</p>
                  <p className="text-slate-400 text-sm mt-1">Only .csv files accepted</p>
                </div>
              </div>
            )}
          </div>
          {errors.file && <p className="text-red-400 text-xs">{errors.file}</p>}
        </div>

        {/* Error */}
        {status === 'error' && (
          <div className="flex items-center gap-3 bg-red-500/10 border border-red-500/30 rounded-xl p-4 text-red-400">
            <AlertCircle size={20} />
            <span className="text-sm">{errorMsg}</span>
          </div>
        )}

        {/* Submit */}
        <button
          type="submit"
          disabled={status === 'analysing'}
          className="w-full bg-green-500 hover:bg-green-600 disabled:bg-slate-700 disabled:cursor-not-allowed text-white py-3 rounded-xl font-semibold transition-colors flex items-center justify-center gap-2"
        >
          {status === 'analysing' ? (
            <>
              <Loader size={18} className="animate-spin" />
              Running Analysis…
            </>
          ) : (
            <>
              <Cpu size={18} />
              Run Analysis
            </>
          )}
        </button>
      </form>

      {/* Sample CSV hint */}
      <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-4 text-xs text-slate-400">
        <p className="font-semibold text-slate-300 mb-2">Sample CSV format:</p>
        <pre className="font-mono">
<pre className="font-mono">
{`sampleWavelength,sampleIntensity,pureWavelength,pureIntensity
400,0.13,400,0.10
410,0.15,410,0.12
420,0.20,420,0.15
430,0.25,430,0.18
440,0.31,440,0.22`}
</pre>
        </pre>
      </div>
    </div>
  );
}
