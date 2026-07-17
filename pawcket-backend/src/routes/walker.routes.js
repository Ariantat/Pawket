// src/routes/walker.routes.js
const router = require('express').Router();
const requireAuth = require('../middleware/requireAuth');
const requireRole = require('../middleware/requireRole');
const provider = require('../controllers/provider.controller');

const multer = require('multer');
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

// Public search
router.get('/search', provider.search('walker'));

// Authenticated routes
router.use(requireAuth);

router.get('/me',    requireRole('walker'), provider.getMine('walker'));
router.post('/me',   requireRole('walker'), provider.upsertMine('walker'));
router.patch('/me',  requireRole('walker'), provider.upsertMine('walker'));
router.delete('/me', requireRole('walker'), provider.deleteMine('walker'));

// Avatar endpoints (WALKER, not sitter)
router.post('/me/avatar',      requireRole('walker'), upload.single('image'), provider.uploadMyAvatar('walker'));
router.post('/me/avatar-url',  requireRole('walker'), provider.setMyAvatarUrl('walker'));
router.get('/:id/avatar', provider.getAvatar);
router.delete('/me/avatar',    requireRole('walker'), provider.deleteMyAvatar('walker'));

// Get by id
router.get('/:id', provider.getById);

module.exports = router;
