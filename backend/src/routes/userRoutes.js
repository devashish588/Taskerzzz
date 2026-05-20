const express = require('express');
const router = express.Router();
const { authenticate, adminOrAbove } = require('../middleware/auth');
const ctrl = require('../controllers/userController');

router.get('/', authenticate, adminOrAbove, ctrl.getUsers);
router.get('/:id', authenticate, ctrl.getUser);
router.put('/:id', authenticate, ctrl.updateUser);
router.delete('/:id', authenticate, adminOrAbove, ctrl.deleteUser);
router.get('/:id/stats', authenticate, ctrl.getUserStats);
router.put('/:id/daily-target', authenticate, adminOrAbove, ctrl.setDailyTarget);

module.exports = router;
