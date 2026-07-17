// src/routes/sitter.routes.js
const express = require('express');
const router = express.Router();

const requireAuth = require('../middleware/requireAuth');   
const requireRole = require('../middleware/requireRole');  
const provider = require('../controllers/provider.controller');
const multer = require('multer');
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });



router.get('/search', provider.search('sitter')); // public
router.get('/:id', provider.getById); // Move BEFORE requireAuth to make it public

router.use(requireAuth);
router.get('/me',    requireRole('sitter'), provider.getMine('sitter'));
router.post('/me',   requireRole('sitter'), provider.upsertMine('sitter'));
router.patch('/me',  requireRole('sitter'), provider.upsertMine('sitter'));
router.delete('/me', requireRole('sitter'), provider.deleteMine('sitter'));


router.post('/me/avatar', requireAuth, requireRole('sitter'), upload.single('image'), provider.uploadMyAvatar('sitter'));
router.post('/me/avatar-url', requireAuth, requireRole('sitter'), provider.setMyAvatarUrl('sitter'));
router.get('/:id/avatar', provider.getAvatar);
router.delete('/me/avatar', requireAuth, requireRole('sitter'), provider.deleteMyAvatar('sitter'));

// router.get('/:id', provider.getById);
router.use(requireAuth);

module.exports = router; 
