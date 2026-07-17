const mongoose = require('mongoose');

const FeedbackSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    provider: { type: mongoose.Schema.Types.ObjectId, ref: 'Provider', required: true, index: true },
    serviceRequest: { type: mongoose.Schema.Types.ObjectId, ref: 'ServiceRequest', index: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true, trim: true },
  },
  { timestamps: true, collection: 'feedback' }
);

FeedbackSchema.index({ user: 1, serviceRequest: 1 }, { unique: true, sparse: true });
FeedbackSchema.index({ provider: 1, createdAt: -1 });

module.exports = mongoose.model('Feedback', FeedbackSchema);
