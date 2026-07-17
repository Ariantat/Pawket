// src/routes/auth.routes.js
const express = require('express');
const router = express.Router();

const {
  register,
  login,
  me,
  requestPasswordReset,
  resetPassword,
} = require('../controllers/auth.controller'); 

const requireAuth = require('../middleware/requireAuth'); 

router.post('/register', register);
router.post('/login', login);
router.get('/me', requireAuth, me);


router.post('/request-reset', requestPasswordReset);
router.post('/reset-password', resetPassword);

module.exports = router;
