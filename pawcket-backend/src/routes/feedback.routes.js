const router = require('express').Router();
const requireAuth = require('../middleware/requireAuth');
const ctl = require('../controllers/feedback.controller');

router.use(requireAuth);

router.post('/', ctl.create);
router.get('/mine', ctl.listMine);
router.get('/provider/:providerId', ctl.listForProvider);

module.exports = router;
