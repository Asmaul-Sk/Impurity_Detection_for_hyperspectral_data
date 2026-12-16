import mongoose from 'mongoose';

const detectedImpuritySchema = new mongoose.Schema({
  name: String,
  wavelengthStart: Number,
  wavelengthEnd: Number,
  confidence: Number,
  severity: String,
});

const analysisSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    ref: 'User',
  },
  sampleId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    ref: 'Sample',
  },
  sampleName: {
    type: String,
    required: true,
  },
  wavelengthData: {
    type: [Number],
    required: true,
  },
  intensityData: {
    type: [Number],
    required: true,
  },
  qualityScore: {
    type: Number,
    required: true,
  },
  purityPercentage: {
    type: Number,
    required: true,
  },
  impurityPercentage: {
    type: Number,
    required: true,
  },
  confidenceScore: {
    type: Number,
    required: true,
  },
  detectedImpurities: [detectedImpuritySchema],
  recommendations: [String],
  status: {
    type: String,
    default: 'Completed',
  }
}, {
  timestamps: true,
});

const Analysis = mongoose.model('Analysis', analysisSchema);
export default Analysis;
