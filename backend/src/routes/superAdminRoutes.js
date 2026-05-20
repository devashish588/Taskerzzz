const express = require('express');
const router = express.Router();
const { authenticate, superAdminOnly } = require('../middleware/auth');
const ctrl = require('../controllers/superAdminController');

router.use(authenticate, superAdminOnly);

router.post('/admins', ctrl.createAdmin);
router.get('/admins', ctrl.getAdmins);
router.get('/admins/:id', ctrl.getAdmin);
router.delete('/admins/:id', ctrl.deactivateAdmin);
router.get('/analytics', ctrl.getGlobalAnalytics);

module.exports = router;
