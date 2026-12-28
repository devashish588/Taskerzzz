const prisma = require('../utils/prisma');
const bcrypt = require('bcryptjs');
const { paginate, paginatedResponse } = require('../utils/pagination');
const { canViewUser, canManageUser, isSuperAdmin } = require('../utils/access');
const { isProtectedDemoAccount } = require('../demo/accounts');

const DEMO_LOCKED = { error: 'Demo accounts are locked: their password, role and status can\'t be changed.' };

// Get all users (Admin or above)
const getUsers = async (req, res, next) => {
  try {
    const { page, limit, search, role } = req.query;
    const { skip, take, page: p, limit: l } = paginate(page, limit);

    const where = { deletedAt: null };
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }
    if (role) where.role = role;

    // Scope: Admin sees only their taskers
    if (req.user.role === 'ADMIN') {
      where.managerId = req.user.id;
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take,
        select: { id: true, name: true, email: true, role: true, avatar: true, isActive: true, dailyTarget: true, createdAt: true },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.count({ where }),
    ]);

    res.json(paginatedResponse(users, total, p, l));
  } catch (error) {
    next(error);
  }
};

// Get user by ID
const getUser = async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.params.id },
      select: {
        id: true, name: true, email: true, role: true, avatar: true,
        isActive: true, createdAt: true, updatedAt: true,
        _count: { select: { assignedTasks: true, createdTasks: true } },
      },
    });

    if (!user) return res.status(404).json({ error: 'User not found' });
    if (!(await canViewUser(req.user, req.params.id))) return res.status(403).json({ error: 'Access denied' });

    res.json({ user });
  } catch (error) {
    next(error);
  }
};

// Update user
// - Anyone: their own name, avatar and password.
// - Admins: name and active status of their own taskers.
// - Super Admin: name, active status and role (ADMIN/TASKER) of anyone but themselves.
// Nobody changes another person's password here, and nobody can grant SUPER_ADMIN.
const updateUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const isSelf = req.user.id === id;
    if (!isSelf && !(await canManageUser(req.user, id))) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const target = await prisma.user.findUnique({ where: { id }, select: { email: true } });
    if (!target) return res.status(404).json({ error: 'User not found' });

    const data = {};
    if (req.body.name) data.name = req.body.name;
    if (req.body.avatar !== undefined) data.avatar = req.body.avatar;

    if (req.body.password) {
      if (!isSelf) return res.status(403).json({ error: 'You can only change your own password' });
      if (String(req.body.password).length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters' });
      data.password = await bcrypt.hash(req.body.password, 12);
    }

    if (!isSelf && req.body.isActive !== undefined) data.isActive = Boolean(req.body.isActive);

    if (req.body.role !== undefined) {
      if (isSelf || !isSuperAdmin(req.user)) return res.status(403).json({ error: 'Only the Super Admin can change roles' });
      if (!['ADMIN', 'TASKER'].includes(req.body.role)) return res.status(400).json({ error: 'Role must be ADMIN or TASKER' });
      data.role = req.body.role;
    }

    const locksDemo = data.password !== undefined || data.isActive !== undefined || data.role !== undefined;
    if (locksDemo && isProtectedDemoAccount(target.email)) return res.status(403).json(DEMO_LOCKED);

    const user = await prisma.user.update({
      where: { id },
      data,
      select: { id: true, name: true, email: true, role: true, avatar: true, isActive: true },
    });

    res.json({ user });
  } catch (error) {
    next(error);
  }
};

// Delete user (deactivate)
const deleteUser = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (id === req.user.id) {
      return res.status(400).json({ error: 'Cannot deactivate your own account' });
    }
    if (!(await canManageUser(req.user, id))) return res.status(403).json({ error: 'Access denied' });

    const target = await prisma.user.findUnique({ where: { id }, select: { email: true } });
    if (!target) return res.status(404).json({ error: 'User not found' });
    if (isProtectedDemoAccount(target.email)) return res.status(403).json(DEMO_LOCKED);

    await prisma.user.update({
      where: { id },
      data: { isActive: false },
    });

    res.json({ message: 'User deactivated' });
  } catch (error) {
    next(error);
  }
};

// Get user stats
const getUserStats = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!(await canViewUser(req.user, id))) return res.status(403).json({ error: 'Access denied' });

    const user = await prisma.user.findUnique({ where: { id }, select: { dailyTarget: true } });
    const [total, completed, inProgress, inReview, flagged, skipped, overdue, assigned] = await Promise.all([
      prisma.task.count({ where: { assignedToId: id, deletedAt: null } }),
      prisma.task.count({ where: { assignedToId: id, status: 'COMPLETED', deletedAt: null } }),
      prisma.task.count({ where: { assignedToId: id, status: 'IN_PROGRESS', deletedAt: null } }),
      prisma.task.count({ where: { assignedToId: id, status: 'IN_REVIEW', deletedAt: null } }),
      prisma.task.count({ where: { assignedToId: id, status: 'FLAGGED', deletedAt: null } }),
      prisma.task.count({ where: { assignedToId: id, status: 'SKIPPED', deletedAt: null } }),
      prisma.task.count({ where: { assignedToId: id, deletedAt: null, status: { notIn: ['COMPLETED', 'SKIPPED'] }, dueDate: { lt: new Date() } } }),
      prisma.task.count({ where: { assignedToId: id, status: 'ASSIGNED', deletedAt: null } }),
    ]);

    const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
    const [todayAssigned, todayCompleted] = await Promise.all([
      prisma.task.count({ where: { assignedToId: id, deletedAt: null, createdAt: { gte: todayStart } } }),
      prisma.task.count({ where: { assignedToId: id, status: 'COMPLETED', deletedAt: null, completedAt: { gte: todayStart } } }),
    ]);

    const scoredTasks = await prisma.task.findMany({
      where: { assignedToId: id, deletedAt: null, status: 'COMPLETED', qualityScore: { not: null } },
      select: { qualityScore: true, timeScore: true },
    });
    const avgQuality = scoredTasks.length > 0 ? Math.round(scoredTasks.reduce((s, t) => s + t.qualityScore, 0) / scoredTasks.length) : 0;
    const timeScoredTasks = scoredTasks.filter(t => t.timeScore != null);
    const avgTimeScore = timeScoredTasks.length > 0 ? Math.round(timeScoredTasks.reduce((s, t) => s + t.timeScore, 0) / timeScoredTasks.length) : 0;

    res.json({
      stats: {
        total, completed, inProgress, inReview, flagged, skipped, overdue, assigned,
        dailyTarget: user?.dailyTarget || 15,
        todayAssigned, todayCompleted,
        completionRate: total > 0 ? Math.round((completed / total) * 100) : 0,
        approvalRate: (completed + flagged) > 0 ? Math.round((completed / (completed + flagged)) * 100) : 0,
        avgQuality,
        avgTimeScore,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Set daily target
const setDailyTarget = async (req, res, next) => {
  try {
    const { dailyTarget } = req.body;
    if (!(await canManageUser(req.user, req.params.id))) return res.status(403).json({ error: 'Access denied' });
    if (!dailyTarget || dailyTarget < 1) return res.status(400).json({ error: 'Invalid daily target' });
    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: { dailyTarget: parseInt(dailyTarget) },
      select: { id: true, name: true, dailyTarget: true },
    });
    res.json({ user });
  } catch (error) {
    next(error);
  }
};

module.exports = { getUsers, getUser, updateUser, deleteUser, getUserStats, setDailyTarget };
