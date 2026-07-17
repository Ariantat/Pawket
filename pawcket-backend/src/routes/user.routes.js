// pawcket-backend/src/routes/user.routes.js
const router = require('express').Router();
const multer = require('multer');
const user = require('../controllers/user.controller');
const requireAuth = require('../middleware/requireAuth');

const upload = multer({
  limits: { fileSize: 3 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!/^image\//.test(file.mimetype)) return cb(new Error('Only image files are allowed'));
    cb(null, true);
  },
});

router.post('/', user.createUser);
router.get('/', user.getUsers);
router.get('/search', requireAuth, user.searchUsers);
router.get('/:id', user.getUserById);
router.patch('/:id', user.updateUser);
router.delete('/:id', user.deleteUser);

router.post('/me/avatar', requireAuth, upload.single('file'), user.uploadMyAvatar);
router.post('/me/avatar-url', requireAuth, user.setMyAvatarUrl);
router.post('/me/avatar-generate', requireAuth, user.generateMyAvatar);
router.delete('/me/avatar', requireAuth, user.deleteMyAvatar);
router.get('/:id/avatar', user.getUserAvatar);

module.exports = router;
