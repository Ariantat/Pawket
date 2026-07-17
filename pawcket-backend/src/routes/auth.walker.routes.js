const router = require('express').Router();
const requireAuth = require('../middleware/requireAuth');
const { registerWithRole, loginWithRole, me, requestPasswordReset, resetPassword } = require('../controllers/authProvider.controller');


router.post('/register', registerWithRole('walker'));
router.post('/login', loginWithRole('walker'));
router.get('/me', requireAuth, me);
router.post('/request-reset', requestPasswordReset);
router.post('/reset-password', resetPassword);


module.exports = router;