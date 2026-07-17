const router = require('express').Router();
const requireAuth = require('../middleware/requireAuth');
const { registerWithRole, loginWithRole, me, requestPasswordReset, resetPassword } = require('../controllers/authProvider.controller');


router.post('/register', registerWithRole('sitter'));
router.post('/login', loginWithRole('sitter'));
router.get('/me', requireAuth, me);
router.post('/request-reset', requestPasswordReset);
router.post('/reset-password', resetPassword);


module.exports = router;