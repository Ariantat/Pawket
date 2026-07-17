// src/routes/message.routes.js
const express = require('express');
const router = express.Router();

// make sure this path matches your project structure:
const requireAuth = require('../middleware/requireAuth');
const flexAuth = require('../middleware/flexAuth');

const ctrl = require('../controllers/message.controller');
const messageController = require('../controllers/message.controller');

// router.use(requireAuth);
router.use(flexAuth); // Apply to all message routes

// Groups
router.post('/groups', ctrl.createGroup);
router.post('/:id/participants', ctrl.addParticipants);
router.post('/:id/join', ctrl.joinGroup);         

// Lists & history
router.get('/', ctrl.listConversations);

// Messages
router.post('/:id', ctrl.sendMessage);
router.get('/:id/messages', ctrl.getMessages);
// router.delete('/:id', requireAuth, message.deleteConversation);
router.delete('/:id', messageController.deleteConversation);  // Make sure this is here

module.exports = router;
