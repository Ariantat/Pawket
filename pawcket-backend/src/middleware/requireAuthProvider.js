// src/middleware/requireAuthProvider.js
const jwt = require('jsonwebtoken');
const Provider = require('../models/Provider');

module.exports = async function requireAuthProvider(req, res, next) {
  const hdr = req.headers.authorization || '';
  const token = hdr.startsWith('Bearer ') ? hdr.slice(7) : null;

  if (!token) return res.status(401).json({ error: 'Missing Authorization header (Bearer token)' });

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const provider = await Provider.findById(payload.id).lean();
    if (!provider) return res.status(401).json({ error: 'Invalid token' });

    req.provider = provider;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
};
