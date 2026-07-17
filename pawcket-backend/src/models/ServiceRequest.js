// src/models/ServiceRequest.js
const mongoose = require('mongoose');

const serviceRequestSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    pets: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Pet',
        required: true,
      },
    ],
    service_type: {
      type: String,
      enum: ['Dog Walking', 'Pet Sitting', 'Feeding', 'Other'],
      required: true,
    },
    start_time: {
      type: Date,
      required: true,
    },
    duration_minutes: {
      type: Number,
      required: true,
      min: 1,
    },
    location_text: {
      type: String,
      required: true,
    },
    budget: {
      type: Number,
      required: true,
      min: 0,
    },
    description: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ['open', 'in-progress', 'completed', 'cancelled'],
      default: 'open',
    },
    assigned_provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Provider',
      default: null,
    },
    photos: [String],
    applicants: [
      {
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Provider',
          required: true,
        },
        appliedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    completion_request: {
      requested_by: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Provider'
      },
      requested_at: Date,
      status: {
        type: String,
        enum: ['pending', 'accepted', 'rejected'],
        default: null
      }
    }
  },
  {
    timestamps: true,
  },

);

// Indexes for efficient querying
serviceRequestSchema.index({ owner: 1, status: 1 });
serviceRequestSchema.index({ status: 1, createdAt: -1 });
serviceRequestSchema.index({ service_type: 1, status: 1 });
serviceRequestSchema.index({ assigned_provider: 1, status: 1 });

module.exports = mongoose.model('ServiceRequest', serviceRequestSchema);
