// pawcket-backend/src/controllers/user.controller.js
const User = require('../models/User');
const bcrypt = require('bcryptjs');
const sharp = require('sharp');
const avatarService = require('../services/avatarService');

const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

exports.createUser = asyncHandler(async (req, res) => {
  const { email, username, password, roles, profile, credit_balance, location } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: 'email and password are required' });
  const exists = await User.findOne({ email }).lean();
  if (exists) return res.status(400).json({ error: 'email already exists' });
  const passwordHash = await bcrypt.hash(password, 10);
  
  // Generate automatic avatar if not provided
  const avatarUrl = profile?.avatarUrl || avatarService.generateUserAvatar(email);
  
  const user = await User.create({
    email,
    username,
    passwordHash,
    roles: Array.isArray(roles) ? roles : [],
    profile: {
      fullName: profile?.fullName || '',
      phone: profile?.phone || '',
      avatarUrl: avatarUrl,
      avatar: profile?.avatar || null,
      bio: profile?.bio || ''
    },
    credit_balance: typeof credit_balance === 'number' ? credit_balance : 0,
    location: location || null
  });
  const out = await User.findById(user._id).select('-passwordHash').lean();
  res.status(201).json(out);
});

exports.getUsers = asyncHandler(async (_req, res) => {
  const users = await User.find().select('-passwordHash').lean();
  res.json(users);
});

// Add search user function - Connie
exports.searchUsers = async (req, res) => {
  try {
    const { q } = req.query;
    if (!q || q.trim().length < 2) {
      return res.json([]);
    }
    
    const users = await User.find({
      $or: [
        { 'profile.fullName': { $regex: q, $options: 'i' } },
        { email: { $regex: q, $options: 'i' } },
        { username: { $regex: q, $options: 'i' } }
      ],
      _id: { $ne: req.user.id }
    })
    .select('email username profile.fullName profile.avatarUrl')
    .limit(10)
    .lean();
    
    // Format response to match frontend expectations
    const formatted = users.map(u => ({
      _id: u._id,
      name: u.profile?.fullName || u.username || u.email,
      email: u.email,
      profile: {
        avatarUrl: u.profile?.avatarUrl
      }
    }));
    
    res.json(formatted);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getUserById = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select('-passwordHash').lean();
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(user);
});

exports.updateUser = asyncHandler(async (req, res) => {
  const updates = {};
  if (req.body.username !== undefined) updates.username = req.body.username;
  if (req.body.roles !== undefined) updates.roles = Array.isArray(req.body.roles) ? req.body.roles : [];
  if (req.body.credit_balance !== undefined) updates.credit_balance = req.body.credit_balance;
  if (req.body.location !== undefined) updates.location = req.body.location;
  if (req.body.profile !== undefined) {
    for (const k of ['fullName', 'phone', 'avatarUrl', 'bio']) {
      if (req.body.profile[k] !== undefined) updates[`profile.${k}`] = req.body.profile[k];
    }
  }
  if (req.body.password) {
    const passwordHash = await bcrypt.hash(req.body.password, 10);
    updates.passwordHash = passwordHash;
  }
  const user = await User.findByIdAndUpdate(req.params.id, { $set: updates }, { new: true }).select('-passwordHash');
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(user);
});

exports.deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findByIdAndDelete(req.params.id).select('-passwordHash');
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({ deleted: true, id: user._id });
});

exports.uploadMyAvatar = asyncHandler(async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  const processed = await sharp(req.file.buffer).rotate().resize(512, 512, { fit: 'cover' }).toFormat('webp', { quality: 82 }).toBuffer({ resolveWithObject: true });
  const user = await User.findByIdAndUpdate(
    req.user.id,
    {
      $set: {
        'profile.avatar': {
          data: processed.data,
          contentType: 'image/webp',
          width: 512,
          height: 512,
          bytes: processed.data.length
        }
      }
    },
    { new: true, select: '_id' }
  );
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({ message: 'Avatar uploaded', bytes: processed.data.length });
});

exports.setMyAvatarUrl = asyncHandler(async (req, res) => {
  const { url } = req.body || {};
  try {
    const u = new URL(url);
    if (u.protocol !== 'https:') throw new Error();
  } catch {
    return res.status(400).json({ error: 'Provide a valid https image URL' });
  }
  const user = await User.findByIdAndUpdate(req.user.id, { $set: { 'profile.avatarUrl': url } }, { new: true, select: '_id' });
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({ message: 'Avatar URL saved' });
});

exports.getUserAvatar = asyncHandler(async (req, res) => {
  const preferUrl = (req.query.prefer || '').toLowerCase() === 'url';
  const user = await User.findById(req.params.id).select('profile.avatar profile.avatarUrl').lean();
  if (!user) return res.status(404).json({ error: 'User not found' });
  const hasBinary = !!user.profile?.avatar?.data?.length;
  const hasUrl = !!user.profile?.avatarUrl;
  if (preferUrl && hasUrl) return res.redirect(user.profile.avatarUrl);
  if (hasBinary) {
    res.set('Content-Type', user.profile.avatar.contentType || 'image/webp');
    res.set('Cache-Control', 'public, max-age=86400');
    return res.send(user.profile.avatar.data);
  }
  if (hasUrl) return res.redirect(user.profile.avatarUrl);
  res.status(404).json({ error: 'No avatar' });
});

exports.deleteMyAvatar = asyncHandler(async (req, res) => {
  const which = (req.query.which || '').toLowerCase();
  const $set = {};
  if (!which || which === 'binary') $set['profile.avatar'] = null;
  if (!which || which === 'url') $set['profile.avatarUrl'] = '';
  await User.findByIdAndUpdate(req.user.id, { $set });
  res.json({ message: 'Avatar cleared', cleared: which || 'both' });
});


exports.generateMyAvatar = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id).select('email');
  if (!user) return res.status(404).json({ error: 'User not found' });

  // Generate new avatar URL using email as seed
  const avatarUrl = avatarService.generateUserAvatar(user.email);

  // Update user's avatar URL
  await User.findByIdAndUpdate(req.user.id, { 
    $set: { 'profile.avatarUrl': avatarUrl } 
  });

  res.json({ 
    message: 'New avatar generated successfully',
    avatarUrl: avatarUrl
  });
});
