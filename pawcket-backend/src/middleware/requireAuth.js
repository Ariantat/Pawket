const jwt = require('jsonwebtoken');

module.exports = function requireAuth(req, res, next) {
  const hdr = req.headers.authorization || '';
  const token = hdr.startsWith('Bearer ') ? hdr.slice(7) : null;

  if (!token) return res.status(401).json({ error: 'Missing Authorization header (Bearer token)' });

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
   
    req.user = { id: payload.sub, _id:payload.sub, email: payload.email, roles: payload.roles };
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
};
