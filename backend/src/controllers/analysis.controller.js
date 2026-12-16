import axios from 'axios';

const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://localhost:5001';

/**
 * POST /api/analysis/run
 *
 * Receives CSV text from frontend, forwards it to the Python ML service,
 * and returns the analysis result.
 *
 * Body: {
 *   csvText: string       — raw CSV file content
 *   sampleName: string
 *   sampleId: string
 *   materialType: string
 *   description?: string
 * }
 */
export const runMLAnalysis = async (req, res) => {
  const { csvText, sampleName, sampleId, materialType, description } = req.body;

  // ── Validate ──────────────────────────────────────────────────────────────
  if (!csvText || typeof csvText !== 'string') {
    return res.status(400).json({ error: 'csvText is required.' });
  }
  if (!sampleName || !sampleId || !materialType) {
    return res.status(400).json({ error: 'sampleName, sampleId, and materialType are required.' });
  }

  // ── Call Python ML service ─────────────────────────────────────────────────
  let mlResult;
  try {
    const response = await axios.post(
      `${ML_SERVICE_URL}/analyze/csv`,
      { csvText },
      { timeout: 30_000 }   // 30 s timeout
    );

    if (!response.data?.success) {
      throw new Error(response.data?.error || 'ML service returned an error.');
    }
    mlResult = response.data.result;

  } catch (err) {
    const isConnectionError = err.code === 'ECONNREFUSED' || err.code === 'ENOTFOUND';
    if (isConnectionError) {
      return res.status(503).json({
        error: 'ML service unavailable',
        message: 'Python ML service is not running. Please start it with ml-service/start.bat',
        fallback: true,   // tells frontend to use browser-side fallback
      });
    }
    return res.status(500).json({
      error: 'Analysis failed',
      message: err.response?.data?.error || err.message,
    });
  }

  // ── Build full result ──────────────────────────────────────────────────────
  const analysisId = `ANALYSIS-${Date.now()}`;
  const fullResult = {
    id: analysisId,
    sampleName,
    sampleId,
    materialType,
    description: description || '',
    createdAt: new Date().toISOString(),
    engine: 'python-ml',   // marks that ML was used
    ...mlResult,
  };

  return res.status(200).json({ success: true, result: fullResult });
};
