// src/models/MedicalDoc.js
const mongoose = require('mongoose');

const MedicalDocSchema = new mongoose.Schema(
  {
    owner:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    pet:     { type: mongoose.Schema.Types.ObjectId, ref: 'Pet' },

    
    filename:     String,
    mimeType:     String,
    size:         Number,

    
    extractedText: String,

    
    kind: {
      type: String,
      enum: ['prescription', 'medical_history', 'vaccines', 'health_record', 'other'],
      default: 'other',
    },

    
    data: { type: mongoose.Schema.Types.Mixed, required: true },
  },
  { timestamps: true }
);


MedicalDocSchema.index({ owner: 1, createdAt: -1 });
MedicalDocSchema.index({ pet: 1, createdAt: -1 });
MedicalDocSchema.index({ kind: 1, createdAt: -1 });

module.exports = mongoose.model('MedicalDoc', MedicalDocSchema);
