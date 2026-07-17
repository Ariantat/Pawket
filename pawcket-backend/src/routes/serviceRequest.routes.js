// src/routes/serviceRequest.routes.js
const router = require('express').Router();
const requireAuth = require('../middleware/requireAuth');
const flexAuth = require('../middleware/flexAuth');
const ctl = require('../controllers/serviceRequest.controller');

// Public
router.get('/', ctl.listOpen);

// Owner only
router.get('/mine', requireAuth, ctl.listMine);
router.post('/', requireAuth, ctl.create);
router.patch('/:id', requireAuth, ctl.update);
router.post('/:id/cancel', requireAuth, ctl.cancel);
router.get('/:id/applicants', requireAuth, ctl.getApplicants);

// Flex (owner OR provider)
router.get('/:id', flexAuth, ctl.getById);
router.post('/:id/apply', flexAuth, ctl.apply);
router.delete('/:id/apply', flexAuth, ctl.removeApplication);

// Owner routes
router.post('/:id/assign', requireAuth, ctl.assignProvider);
router.post('/:id/complete/accept', requireAuth, ctl.acceptCompletion);

// Provider routes  
router.get('/assigned/mine', flexAuth, ctl.getMyAssignments);
router.post('/:id/complete/request', flexAuth, ctl.requestCompletion);

// CRUD-ish
router.post('/', ctl.create);
router.get('/:id', ctl.getById);
router.patch('/:id', ctl.update);
router.post('/:id/cancel', ctl.cancel);
router.post('/:id/assign', ctl.assignProvider);
router.post('/:id/complete', ctl.complete);

module.exports = router; // << IMPORTANT
