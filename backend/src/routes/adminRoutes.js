const express = require('express');
const router = express.Router();
const { authenticate, adminOrAbove } = require('../middleware/auth');
const ctrl = require('../controllers/adminController');

router.use(authenticate, adminOrAbove);

router.post('/invite-tasker', ctrl.inviteTasker);
router.get('/taskers', ctrl.getTaskers);
router.get('/taskers/:id', ctrl.getTasker);
router.delete('/taskers/:id', ctrl.deactivateTasker);
router.get('/analytics', ctrl.getAdminAnalytics);
router.get('/analytics/tasker/:id', ctrl.getTaskerAnalytics);

module.exports = router;
