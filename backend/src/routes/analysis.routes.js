import express from 'express';
import { runMLAnalysis } from '../controllers/analysis.controller.js';

const router = express.Router();

// POST /api/analysis/run
// Body: { csvText: string, sampleName, sampleId, materialType, description }
router.post('/run', runMLAnalysis);

export default router;
