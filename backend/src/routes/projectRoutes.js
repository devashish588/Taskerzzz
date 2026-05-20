const express = require('express');
const router = express.Router();
const { authenticate, adminOrAbove } = require('../middleware/auth');
const ctrl = require('../controllers/projectController');

router.get('/', authenticate, ctrl.getProjects);
router.post('/', authenticate, adminOrAbove, ctrl.createProject);
router.get('/:id', authenticate, ctrl.getProject);
router.put('/:id', authenticate, adminOrAbove, ctrl.updateProject);
router.delete('/:id', authenticate, adminOrAbove, ctrl.deleteProject);
router.post('/:id/members', authenticate, adminOrAbove, ctrl.addMember);
router.delete('/:id/members/:userId', authenticate, adminOrAbove, ctrl.removeMember);

module.exports = router;
