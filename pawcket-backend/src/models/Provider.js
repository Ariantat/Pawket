const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const ProviderSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },

    // Provider type: sitter or walker
    type: { type: String, enum: ['sitter', 'walker'], required: true, index: true },

    // Basic profile info
    displayName: { type: String, trim: true, required: true },
    bio: { type: String, trim: true, default: '' },
    services: { type: [String], default: [] },
    age: { type: Number, min: 0 },

    // Ratings
    rating: { type: Number, min: 0, max: 5, default: 0 },
    rating_count: { type: Number, min: 0, default: 0 },

    // Status
    isActive: { type: Boolean, default: true },
  },
  {
    timestamps: true,
    collection: 'providers',
  }
);

// Password hashing
ProviderSchema.pre('save', async function () {
  if (this.isModified('passwordHash')) {
    this.passwordHash = await bcrypt.hash(this.passwordHash, 10);
  }
});

// Compare password method
ProviderSchema.methods.comparePassword = async function (password) {
  return bcrypt.compare(password, this.passwordHash);
};

// Indexes for faster searches
ProviderSchema.index({ type: 1, isActive: 1, rating: -1 });

module.exports = mongoose.model('Provider', ProviderSchema);
