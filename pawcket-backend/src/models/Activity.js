const mongoose = require('mongoose');

const activitySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    pet: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Pet',
      required: true,
    },
    category: {
      type: String,
      enum: ['Feeding', 'Walking', 'Medication', 'Vet Visit', 'Grooming', 'Training'],
      required: true,
    },
    date: {
      type: Date,
      required: true,
    },
    time: {
      type: String,
      required: true,
    },
    location: String,
    notes: String,

    completed: {
      type: Boolean,
      default: false,
    },

    // Feeding
    feedingType: {
      type: String,
      enum: ['Breakfast', 'Lunch', 'Dinner', 'Snack'],
    },

    // Walking
    walkingType: {
      type: String,
      enum: ['Walk', 'Run', 'Play'],
    },
    walkingDurationMin: String,

    // Medication
    medicationType: {
      type: String,
      enum: ['Pill', 'Liquid', 'Injection', 'Supplement'],
    },
    dosage: {
      type: String,
      enum: ['Low', 'Medium', 'High'],
    },
    frequency: {
      type: String,
      enum: ['Daily', 'Every other day', 'Weekly', 'Every two weeks', 'Monthly'],
    },

    // Vet Visit
    vetVisitType: {
      type: String,
      enum: ['Checkup', 'Vaccination', 'Surgery', 'Emergency'],
    },
    vetClinic: String,

    // Grooming
    groomingType: {
      type: String,
      enum: ['Bath', 'Brush', 'Nail Trimming', 'Ear cleaning'],
    },

    // Training
    trainingType: {
      type: String,
      enum: ['Obedience', 'Socialization', 'Trick Training'],
    },
    trainingDurationMin: String,
  },
  { timestamps: true }
);

module.exports = mongoose.model('Activity', activitySchema);
