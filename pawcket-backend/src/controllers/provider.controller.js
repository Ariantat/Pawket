const Provider = require('../models/Provider');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

// ------------------
// REGISTER
// ------------------
exports.registerProvider = asyncHandler(async (req, res) => {
  const { email, password, displayName, type, age, bio, services } = req.body;

  if (!email || !password || !displayName || !type) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  const existing = await Provider.findOne({ email }).lean();
  if (existing) return res.status(400).json({ error: 'Email already in use' });


  const provider = await Provider.create({
    email,
    passwordHash: password,
    displayName,
    type,
    age,
    bio: bio || '',
    services: services || []
  });

  res.status(201).json({
    id: provider._id,
    email: provider.email,
    displayName: provider.displayName,
    type: provider.type,
    age: provider.age,
    bio: provider.bio,
    services: provider.services
  });
});

// ------------------
// LOGIN
// ------------------
exports.loginProvider = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const provider = await Provider.findOne({ email }).select('+passwordHash');
  if (!provider) return res.status(400).json({ error: 'Invalid credentials' });

  const valid = await bcrypt.compare(password, provider.passwordHash);
  if (!valid) return res.status(400).json({ error: 'Invalid credentials' });

  const token = jwt.sign({ id: provider._id }, process.env.JWT_SECRET, { expiresIn: '7d' });

  res.json({
    token,
    provider: {
      id: provider._id,
      email: provider.email,
      displayName: provider.displayName,
      type: provider.type,
      age: provider.age,
      bio: provider.bio,
      services: provider.services
    }
  });
});

// ------------------
// GET MY PROFILE
// ------------------
exports.getMyProfile = asyncHandler(async (req, res) => {
  const provider = await Provider.findById(req.provider._id).lean();
  if (!provider) return res.status(404).json({ error: 'Provider not found' });

  res.json({
    id: provider._id,
    email: provider.email,
    displayName: provider.displayName,
    type: provider.type,
    age: provider.age,
    bio: provider.bio,
    services: provider.services,
    isActive: provider.isActive,
    rating: provider.rating ?? 5,
    rating_count: provider.rating_count ?? 10,
  });
});

// GET provider by ID (for user/guest view)
exports.getProviderByIdForUsers = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const provider = await Provider.findById(id).lean();

  if (!provider) return res.status(404).json({ error: "Provider not found" });

  res.json({
    id: provider._id,
    email: provider.email,          // optional: maybe hide email for users
    displayName: provider.displayName,
    type: provider.type,
    age: provider.age,
    bio: provider.bio,
    services: provider.services,
    isActive: provider.isActive,
    rating: provider.rating || 5,
    rating_count: provider.rating_count || 5,
  });
});


// Active/Inactive Status Toggle for Provider
exports.toggleProviderStatus = async (req, res) => {
    try {
        const providerId = req.provider._id; // from requireAuthProvider middleware
        const provider = await Provider.findById(providerId);

        if (!provider) {
            return res.status(404).json({ message: "Provider not found" });
        }

        provider.isActive = !provider.isActive; // toggle current status
        await provider.save();

        res.json({ isActive: provider.isActive });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Failed to update provider status" });
    }
};

// ------------------
// UPDATE PROFILE
// ------------------
exports.updateMyProfile = asyncHandler(async (req, res) => {
  const updates = {};
  ['displayName', 'bio', 'age', 'type', 'services'].forEach(field => {
    if (req.body[field] !== undefined) updates[field] = req.body[field];
  });

  const provider = await Provider.findByIdAndUpdate(req.provider._id, { $set: updates }, { new: true }).lean();
  if (!provider) return res.status(404).json({ error: 'Provider not found' });

  res.json(provider);
});

// ------------------
// DELETE PROFILE
// ------------------
exports.deleteMyProfile = asyncHandler(async (req, res) => {
  const provider = await Provider.findByIdAndDelete(req.provider.id);
  if (!provider) return res.status(404).json({ error: 'Provider not found' });

  res.json({ deleted: true });
});
