const crypto = require('crypto');
const { clampDays } = require('../utils/access');
const { isProtectedDemoAccount } = require('../demo/accounts');
const prisma = require('../utils/prisma');
const { sendInviteEmail } = require('../utils/email');

// ─── Invite Tasker (Admin only, max 5) ────────────────────────
const inviteTasker = async (req, res, next) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    const normalizedEmail = email.toLowerCase().trim();

    // Check 5-tasker limit
    const taskerCount = await prisma.user.count({
      where: { managerId: req.user.id, isActive: true, deletedAt: null },
    });

    if (taskerCount >= 5) {
      return res.status(403).json({
        error: 'Tasker limit reached. This admin already manages 5 taskers.',
        currentCount: taskerCount,
      });
    }

    // Check if email already exists
    const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existing) {
      return res.status(409).json({ error: 'User with this email already exists' });
    }

    const token = crypto.randomBytes(32).toString('hex');
    await prisma.inviteToken.create({
      data: {
        email: normalizedEmail,
        token,
        role: 'TASKER',
        invitedById: req.user.id,
        expiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000),
      },
    });

    await sendInviteEmail(normalizedEmail, token);
    res.json({ success: true, message: `Invite sent to ${normalizedEmail}`, token });
  } catch (error) {
    next(error);
  }
};

// ─── List Admin's Taskers ─────────────────────────────────────
const getTaskers = async (req, res, next) => {
  try {
    const taskers = await prisma.user.findMany({
      where: { managerId: req.user.id, deletedAt: null },
      select: {
        id: true, name: true, email: true, avatar: true, isActive: true, dailyTarget: true, createdAt: true,
        _count: { select: { assignedTasks: true } },
        assignedTasks: {
          where: { deletedAt: null },
          select: { status: true, dueDate: true, qualityScore: true, timeScore: true },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    const data = taskers.map(t => {
      const tasks = t.assignedTasks;
      const total = tasks.length;
      const completed = tasks.filter(tk => tk.status === 'COMPLETED').length;
      const flagged = tasks.filter(tk => tk.status === 'FLAGGED').length;
      const overdue = tasks.filter(tk => !['COMPLETED', 'SKIPPED'].includes(tk.status) && tk.dueDate && tk.dueDate < new Date()).length;
      const scored = tasks.filter(tk => tk.qualityScore != null);
      const avgQuality = scored.length > 0 ? Math.round(scored.reduce((s, tk) => s + tk.qualityScore, 0) / scored.length) : null;
      return {
        id: t.id, name: t.name, email: t.email, avatar: t.avatar, isActive: t.isActive,
        dailyTarget: t.dailyTarget, createdAt: t.createdAt,
        total, completed, flagged, overdue, avgQuality,
        completionRate: total > 0 ? Math.round((completed / total) * 100) : 0,
      };
    });

    res.json({ taskers: data, count: data.length, limit: 5 });
  } catch (error) {
    next(error);
  }
};

// ─── Get Tasker Detail ────────────────────────────────────────
const getTasker = async (req, res, next) => {
  try {
    const tasker = await prisma.user.findFirst({
      where: { id: req.params.id, managerId: req.user.id, deletedAt: null },
      select: {
        id: true, name: true, email: true, avatar: true, isActive: true, dailyTarget: true, createdAt: true,
        assignedTasks: {
          where: { deletedAt: null },
          select: { id: true, title: true, status: true, priority: true, dueDate: true, completedAt: true, qualityScore: true, timeScore: true },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!tasker) return res.status(404).json({ error: 'Tasker not found or not in your team' });

    const tasks = tasker.assignedTasks;
    const stats = {
      total: tasks.length,
      completed: tasks.filter(t => t.status === 'COMPLETED').length,
      inProgress: tasks.filter(t => t.status === 'IN_PROGRESS').length,
      flagged: tasks.filter(t => t.status === 'FLAGGED').length,
      overdue: tasks.filter(t => !['COMPLETED', 'SKIPPED'].includes(t.status) && t.dueDate && t.dueDate < new Date()).length,
    };
    stats.completionRate = stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0;

    res.json({ tasker: { ...tasker, stats } });
  } catch (error) {
    next(error);
  }
};

// ─── Deactivate Tasker ────────────────────────────────────────
const deactivateTasker = async (req, res, next) => {
  try {
    const tasker = await prisma.user.findFirst({
      where: { id: req.params.id, managerId: req.user.id, role: 'TASKER' },
    });

    if (!tasker) return res.status(404).json({ error: 'Tasker not found or not in your team' });
    if (isProtectedDemoAccount(tasker.email)) return res.status(403).json({ error: 'Demo accounts can\'t be deactivated.' });

    await prisma.user.update({
      where: { id: req.params.id },
      data: { isActive: false },
    });

    res.json({ success: true, message: 'Tasker deactivated' });
  } catch (error) {
    next(error);
  }
};

// ─── Admin Scoped Analytics ───────────────────────────────────
const getAdminAnalytics = async (req, res, next) => {
  try {
    const taskerIds = await prisma.user.findMany({
      where: { managerId: req.user.id, isActive: true, deletedAt: null },
      select: { id: true },
    }).then(ts => ts.map(t => t.id));

    const taskWhere = { deletedAt: null, assignedToId: { in: taskerIds } };

    const [totalTasks, completed, inProgress, inReview, assigned, flagged, skipped, overdue] = await Promise.all([
      prisma.task.count({ where: taskWhere }),
      prisma.task.count({ where: { ...taskWhere, status: 'COMPLETED' } }),
      prisma.task.count({ where: { ...taskWhere, status: 'IN_PROGRESS' } }),
      prisma.task.count({ where: { ...taskWhere, status: 'IN_REVIEW' } }),
      prisma.task.count({ where: { ...taskWhere, status: 'ASSIGNED' } }),
      prisma.task.count({ where: { ...taskWhere, status: 'FLAGGED' } }),
      prisma.task.count({ where: { ...taskWhere, status: 'SKIPPED' } }),
      prisma.task.count({ where: { ...taskWhere, status: { notIn: ['COMPLETED', 'SKIPPED'] }, dueDate: { lt: new Date() } } }),
    ]);

    const projects = await prisma.project.count({ where: { createdById: req.user.id, deletedAt: null } });

    res.json({
      totalTaskers: taskerIds.length,
      totalProjects: projects,
      totalTasks, completed, inProgress, inReview, assigned, flagged, skipped, overdue,
      completionRate: totalTasks > 0 ? Math.round((completed / totalTasks) * 100) : 0,
    });
  } catch (error) {
    next(error);
  }
};

// ─── Individual Tasker Analytics ──────────────────────────────
const getTaskerAnalytics = async (req, res, next) => {
  try {
    // Verify tasker belongs to this admin
    const tasker = await prisma.user.findFirst({
      where: { id: req.params.id, managerId: req.user.id },
    });
    if (!tasker) return res.status(404).json({ error: 'Tasker not found or not in your team' });

    const days = clampDays(req.query.days);
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const tasks = await prisma.task.findMany({
      where: { assignedToId: req.params.id, completedAt: { gte: startDate }, deletedAt: null, status: 'COMPLETED' },
      select: { completedAt: true, qualityScore: true, timeScore: true },
    });

    const dateMap = {};
    for (let i = 0; i < days; i++) {
      const d = new Date();
      d.setDate(d.getDate() - (days - 1 - i));
      dateMap[d.toISOString().split('T')[0]] = 0;
    }
    tasks.forEach(t => {
      const key = t.completedAt.toISOString().split('T')[0];
      if (dateMap[key] !== undefined) dateMap[key]++;
    });

    res.json({
      timeline: Object.entries(dateMap).map(([date, count]) => ({ date, count })),
      totalCompleted: tasks.length,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { inviteTasker, getTaskers, getTasker, deactivateTasker, getAdminAnalytics, getTaskerAnalytics };
