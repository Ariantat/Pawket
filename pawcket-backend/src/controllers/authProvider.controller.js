// controllers/authProvider.controller.js
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User'); 

function signToken(user) {
  const payload = {
    sub: user._id.toString(),
    email: user.email,
    roles: user.roles || ['owner'],
  };
  const opts = { expiresIn: process.env.JWT_EXPIRES || '7d' };
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not set in environment');
  }
  return jwt.sign(payload, process.env.JWT_SECRET, opts);
}

async function ensureRoleOnUser(user, role) {
  if (!Array.isArray(user.roles)) user.roles = [];
  if (!user.roles.includes(role)) {
    user.roles.push(role);
    
    await user.save({ validateBeforeSave: false });
  }
}

exports.registerWithRole = (role) => async (req, res, next) => {
  try {
    const { email, password, name, username, phone, profile } = req.body || {};
    if (!email || !password) return res.status(400).json({ error: 'email and password are required' });

    const exists = await User.findOne({ email }).lean();
    if (exists) return res.status(409).json({ error: 'Email already registered' });

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      email,
      username,
      passwordHash,
      roles: [role],
      profile: {
        fullName: name || profile?.fullName || 'New User',
        phone: phone || '',
        avatarUrl: profile?.avatarUrl || '',
        bio: profile?.bio || '',
      },
      
      location: { type: 'Point', coordinates: [0, 0] },
    });

    const token = signToken(user);
    const out = user.toObject();
    delete out.passwordHash;
    return res.status(201).json({ token, user: out });
  } catch (err) {
    return next(err);
  }
};

exports.loginWithRole = (role) => async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) return res.status(400).json({ error: 'email and password are required' });

    
    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user) return res.status(401).json({ error: 'Invalid email or password' });

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(401).json({ error: 'Invalid email or password' });

    await ensureRoleOnUser(user, role);

    if (!user.roles.includes(role)) {
      return res.status(403).json({ error: `Account does not have role '${role}'` });
    }

    const token = signToken(user);
    const out = user.toObject();
    delete out.passwordHash;
    return res.json({ token, user: out });
  } catch (err) {
    return next(err);
  }
};

exports.me = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select('-passwordHash').lean();
    if (!user) return res.status(404).json({ error: 'User not found' });
    return res.json(user);
  } catch (err) {
    return next(err);
  }
};

exports.requestPasswordReset = async (req, res, next) => {
  try {
    const { email } = req.body || {};
    if (!email) return res.status(400).json({ error: 'Email is required' });

    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ error: 'No user with this email' });

    
    const resetToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(resetToken).digest('hex');

    user.resetPasswordToken = tokenHash;
    user.resetPasswordExpires = Date.now() + 15 * 60 * 1000; // 15 min
    await user.save({ validateBeforeSave: false });

    
    return res.json({ message: 'Password reset token generated', resetToken });
  } catch (err) {
    return next(err);
  }
};

exports.resetPassword = async (req, res, next) => {
  try {
    const { token, newPassword } = req.body || {};
    if (!token || !newPassword) {
      return res.status(400).json({ error: 'Token and newPassword are required' });
    }

    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

   
    const user = await User.findOne({
      resetPasswordToken: tokenHash,
      resetPasswordExpires: { $gt: Date.now() },
    }).select('+passwordHash');

    if (!user) return res.status(400).json({ error: 'Invalid or expired token' });

    user.passwordHash = await bcrypt.hash(newPassword, 10);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    return res.json({ message: 'Password updated' });
  } catch (err) {
    return next(err);
  }
};
