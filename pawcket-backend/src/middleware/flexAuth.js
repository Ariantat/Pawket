// // src/middleware/flexAuth.js
// const jwt = require('jsonwebtoken');
// 
// module.exports = (req, res, next) => {
//   const authHeader = req.headers.authorization;
//   if (!authHeader?.startsWith('Bearer ')) {
//     return res.status(401).json({ error: 'No token provided' });
//   }
// 
//   const token = authHeader.substring(7);
//   
//   try {
//     // Try decoding as pet owner first
//     const decoded = jwt.verify(token, process.env.JWT_SECRET);
//     req.user = { id: decoded.sub || decoded.id };
//     return next();
//   } catch (err) {
//     // Try as provider token
//     try {
//       const decoded = jwt.verify(token, process.env.PROVIDER_JWT_SECRET || process.env.JWT_SECRET);
//       req.user = { id: decoded.providerId || decoded.id };
//       return next();
//     } catch {
//       return res.status(401).json({ error: 'Invalid token' });
//     }
//   }
// };

// src/middleware/flexAuth.js
const jwt = require('jsonwebtoken');

module.exports = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' });
  }

  const token = authHeader.substring(7);
  
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    console.log('Decoded token:', decoded);
    
    const userId = decoded.id || decoded.sub || decoded.providerId;
    console.log('Extracted userId:', userId);
    
    if (!userId) {
      console.error('No user ID in token:', decoded);
      return res.status(401).json({ error: 'Invalid token - missing user ID' });
    }
    
    req.user = { id: userId };
    console.log('req.user set to:', req.user);
    next();
  } catch (err) {
    console.error('Token error:', err.message);
    return res.status(401).json({ error: 'Invalid token' });
  }
};