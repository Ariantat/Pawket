const mongoose = require('mongoose');
const { Schema } = mongoose;

const AvatarSchema = new Schema(
  {
    data: Buffer,
    contentType: String,
    width: Number,
    height: Number,
    bytes: Number
  },
  { _id: false }
);

const UserSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    username: {
      type: String,
      unique: true,
      sparse: true,
      lowercase: true,
      trim: true,
    },

    

    passwordHash: {
      type: String,
      required: true,
      select: false, 
    },

    roles: {
      type: [String],
      default: ['owner'],
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    
    profile: {
      fullName: { type: String, required: true, trim: true },
      phone: { type: String, trim: true, default: '' },
      avatarUrl: { type: String, trim: true, default: '' },
      avatar: { type: AvatarSchema, default: null }, 
      bio: { type: String, trim: true, default: '' },
    },

    address: {
      line1: { type: String, default: '' },
      line2: { type: String, default: '' },
      city: { type: String, default: '' },
      province: { type: String, default: '' },
      postalCode: { type: String, default: '' },
      country: { type: String, default: 'Canada' },
    },

    
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], default: [0, 0] },
    },

    
    credits: { type: Number, default: 0 },

    
    pets: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Pet' }],

    favorites: [{ type: mongoose.Schema.Types.ObjectId }],

    
    resetPasswordToken: { type: String, select: false },
    resetPasswordExpires: { type: Date, select: false },
  },
  {
    timestamps: true,
    collection: 'users',
  }
);


UserSchema.index({ location: '2dsphere' });

module.exports = mongoose.model('User', UserSchema);
