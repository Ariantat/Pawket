// src/middleware/requireRole.js
module.exports = function requireRole(...needed) {
const must = new Set(needed.flat().filter(Boolean));
return function (req, res, next) {
const roles = (req.user?.roles || []).map((r) => String(r).toLowerCase());
if ([...must].some((r) => roles.includes(String(r).toLowerCase()))) return next();
return res.status(403).json({ error: `Forbidden – requires one of roles: ${[...must].join(', ')}` });
};
};