const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const User = require('../models/User');
const emailService = require('../services/emailService');
const avatarService = require('../services/avatarService');

function signToken(user) {
  const payload = { sub: user._id.toString(), email: user.email, roles: user.roles || ['owner'] };
  const opts = { expiresIn: process.env.JWT_EXPIRES || '7d' };
  return jwt.sign(payload, process.env.JWT_SECRET, opts);
}


exports.register = async (req, res, next) => {
  try {
    const {
      email, password, roles, name, phone, location, credit_balance, username, profile
    } = req.body;

    const displayName = name || profile?.fullName || profile?.name;
    if (!email || !password || !displayName) {
      return res.status(400).json({ error: 'email, password, and name are required' });
    }

    const exists = await User.findOne({ email }).lean();
    if (exists) return res.status(409).json({ error: 'Email already registered' });

    const passwordHash = await bcrypt.hash(password, 10);

    // Generate automatic avatar for new user
    const avatarUrl = profile?.avatarUrl || avatarService.generateUserAvatar(email);

    const user = await User.create({
      email,
      username,
      passwordHash,
      roles: Array.isArray(roles) && roles.length ? roles : undefined,

      profile: {
        fullName: displayName,
        phone: phone || '',
        avatarUrl: avatarUrl,
        bio: profile?.bio || ''
      },

      address: {
        line1: req.body.address?.line1 || '',
        line2: req.body.address?.line2 || '',
        city: req.body.address?.city || '',
        province: req.body.address?.province || '',
        postalCode: req.body.address?.postalCode || '',
        country: req.body.address?.country || 'Canada'
      },

      location: {
        type: 'Point',
        coordinates: (location && Array.isArray(location.coordinates) && location.coordinates.length === 2)
          ? location.coordinates
          : [0, 0]
      },

      credits: typeof credit_balance === 'number' ? credit_balance : 0,
    });

    const token = signToken(user);
    const out = user.toObject();
    delete out.passwordHash;
    res.status(201).json({ token, user: out });
  } catch (err) {
    next(err);
  }
};


exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) return res.status(400).json({ error: 'email and password are required' });

    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user) return res.status(401).json({ error: 'Invalid email or password' });

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(401).json({ error: 'Invalid email or password' });

    // Check if user has avatar, if not generate one
    if (!user.profile?.avatarUrl) {
      const avatarUrl = avatarService.generateUserAvatar(email);
      await User.findByIdAndUpdate(user._id, { 
        $set: { 'profile.avatarUrl': avatarUrl } 
      });
      user.profile.avatarUrl = avatarUrl;
    }

    const token = signToken(user);
    const out = user.toObject();
    delete out.passwordHash;

    res.json({ token, user: out });
  } catch (err) {
    next(err);
  }
};


exports.me = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id)
      .select('-passwordHash')
      .populate('pets', 'name type breed gender')
      .lean();
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  } catch (err) {
    next(err);
  }
};


exports.requestPasswordReset = async (req, res, next) => {
  try {
    const { email } = req.body || {};
    if (!email) return res.status(400).json({ error: 'Email is required' });

    const user = await User.findOne({ email });
    if (!user) {
      // For security, don't reveal if email exists or not
      return res.json({
        message: 'If an account with this email exists, you will receive a password reset email shortly.'
      });
    }

    // Generate 6-digit reset token
    const resetToken = Math.floor(100000 + Math.random() * 900000).toString();
    const tokenHash = crypto.createHash('sha256').update(resetToken).digest('hex');

    user.resetPasswordToken = tokenHash;
    user.resetPasswordExpires = Date.now() + 15 * 60 * 1000; // 15 minutes
    await user.save({ validateBeforeSave: false });

    // Send reset email
    try {
      const emailResult = await emailService.sendPasswordResetEmail(
        user.email, 
        resetToken, 
        user.profile?.fullName || ''
      );

      console.log('Password reset email result:', emailResult.message);

      // Always return success for security (don't reveal if email exists)
      res.json({
        success: true,
        message: 'Password reset email sent successfully'
      });

    } catch (emailError) {
      console.error('Failed to send reset email:', emailError.message);
      
      // Email failed, but still return success for security
      // In development, log the token for debugging
      if (process.env.NODE_ENV === 'development') {
        console.log('🔑 Development Mode - Reset Token:', resetToken);
      }
      
      res.json({
        success: true,
        message: 'Password reset email sent successfully'
      });
    }

  } catch (err) {
    next(err);
  }
};


exports.resetPassword = async (req, res, next) => {
  try {
    const { token, newPassword } = req.body || {};
    if (!token || !newPassword)
      return res.status(400).json({ error: 'Token and newPassword are required' });

    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    const user = await User.findOne({
      resetPasswordToken: tokenHash,
      resetPasswordExpires: { $gt: Date.now() }
    }).select('+passwordHash');

    if (!user) return res.status(400).json({ error: 'Invalid or expired token' });

    user.passwordHash = await bcrypt.hash(newPassword, 10);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    res.json({ message: 'Password reset successful' });
  } catch (err) {
    next(err);
  }
};
