import mongoose from 'mongoose';

const sampleSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    ref: 'User',
  },
  sampleName: {
    type: String,
    required: true,
  },
  sampleId: {
    type: String,
    required: true,
  },
  materialType: {
    type: String,
    required: true,
  },
  description: {
    type: String,
  },
  fileName: {
    type: String,
    required: true,
  },
  filePath: {
    type: String,
    required: true,
  },
}, {
  timestamps: true,
});

const Sample = mongoose.model('Sample', sampleSchema);
export default Sample;
