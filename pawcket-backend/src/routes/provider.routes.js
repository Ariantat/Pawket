const express = require('express');
const router = express.Router();
const providerCtrl = require('../controllers/provider.controller');
const requireAuthProvider = require('../middleware/requireAuthProvider');

// Public
router.post('/register', providerCtrl.registerProvider);
router.post('/login', providerCtrl.loginProvider);
router.get("/public/:id", providerCtrl.getProviderByIdForUsers);

// Protected
router.use(requireAuthProvider);
router.get('/me', providerCtrl.getMyProfile);
router.patch('/me', providerCtrl.updateMyProfile);
router.patch('/toggle-status', providerCtrl.toggleProviderStatus);
router.delete('/me', providerCtrl.deleteMyProfile);


module.exports = router;