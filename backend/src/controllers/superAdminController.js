const bcrypt = require('bcryptjs');
const { isProtectedDemoAccount } = require('../demo/accounts');
const prisma = require('../utils/prisma');
const { paginate, paginatedResponse } = require('../utils/pagination');

// ─── Create Admin (Super Admin only) ──────────────────────────
const createAdmin = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required' });
    }

    // Password validation
    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters' });
    }

    const normalizedEmail = email.toLowerCase().trim();

    const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existing) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const admin = await prisma.user.create({
      data: {
        name,
        email: normalizedEmail,
        password: hashedPassword,
        role: 'ADMIN',
        createdById: req.user.id,
      },
      select: { id: true, name: true, email: true, role: true, avatar: true, isActive: true, createdAt: true },
    });

    res.status(201).json({ success: true, admin });
  } catch (error) {
    next(error);
  }
};

// ─── List all Admins ──────────────────────────────────────────
const getAdmins = async (req, res, next) => {
  try {
    const { page, limit, search } = req.query;
    const { skip, take, page: p, limit: l } = paginate(page, limit);

    const where = { role: 'ADMIN', deletedAt: null };
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [admins, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take,
        select: {
          id: true, name: true, email: true, role: true, avatar: true, isActive: true, createdAt: true,
          _count: { select: { taskers: true } },
          taskers: {
            where: { isActive: true },
            select: {
              id: true, name: true, avatar: true,
              assignedTasks: {
                where: { deletedAt: null },
                select: { status: true },
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.count({ where }),
    ]);

    // Compute stats for each admin
    const data = admins.map(admin => {
      const allTasks = admin.taskers.flatMap(t => t.assignedTasks);
      const totalTasks = allTasks.length;
      const completed = allTasks.filter(t => t.status === 'COMPLETED').length;
      return {
        id: admin.id,
        name: admin.name,
        email: admin.email,
        avatar: admin.avatar,
        isActive: admin.isActive,
        createdAt: admin.createdAt,
        taskerCount: admin._count.taskers,
        totalTasks,
        completedTasks: completed,
        completionRate: totalTasks > 0 ? Math.round((completed / totalTasks) * 100) : 0,
      };
    });

    res.json(paginatedResponse(data, total, p, l));
  } catch (error) {
    next(error);
  }
};

// ─── Get Admin detail ─────────────────────────────────────────
const getAdmin = async (req, res, next) => {
  try {
    const admin = await prisma.user.findFirst({
      where: { id: req.params.id, role: 'ADMIN', deletedAt: null },
      select: {
        id: true, name: true, email: true, role: true, avatar: true, isActive: true, createdAt: true,
        taskers: {
          where: { deletedAt: null },
          select: {
            id: true, name: true, email: true, avatar: true, isActive: true, dailyTarget: true, createdAt: true,
            _count: { select: { assignedTasks: true } },
            assignedTasks: {
              where: { deletedAt: null },
              select: { status: true, completedAt: true, qualityScore: true },
            },
          },
        },
      },
    });

    if (!admin) return res.status(404).json({ error: 'Admin not found' });

    // Compute per-tasker stats
    const taskers = admin.taskers.map(t => {
      const total = t.assignedTasks.length;
      const completed = t.assignedTasks.filter(tk => tk.status === 'COMPLETED').length;
      const flagged = t.assignedTasks.filter(tk => tk.status === 'FLAGGED').length;
      const scored = t.assignedTasks.filter(tk => tk.qualityScore != null);
      const avgQuality = scored.length > 0 ? Math.round(scored.reduce((s, tk) => s + tk.qualityScore, 0) / scored.length) : null;
      return {
        id: t.id, name: t.name, email: t.email, avatar: t.avatar, isActive: t.isActive,
        dailyTarget: t.dailyTarget, createdAt: t.createdAt,
        total, completed, flagged, avgQuality,
        completionRate: total > 0 ? Math.round((completed / total) * 100) : 0,
      };
    });

    const allTasks = admin.taskers.flatMap(t => t.assignedTasks);
    const stats = {
      totalTaskers: admin.taskers.length,
      totalTasks: allTasks.length,
      completedTasks: allTasks.filter(t => t.status === 'COMPLETED').length,
      completionRate: allTasks.length > 0 ? Math.round((allTasks.filter(t => t.status === 'COMPLETED').length / allTasks.length) * 100) : 0,
    };

    res.json({
      admin: { id: admin.id, name: admin.name, email: admin.email, avatar: admin.avatar, isActive: admin.isActive, createdAt: admin.createdAt },
      taskers,
      stats,
    });
  } catch (error) {
    next(error);
  }
};

// ─── Deactivate Admin ─────────────────────────────────────────
const deactivateAdmin = async (req, res, next) => {
  try {
    const admin = await prisma.user.findFirst({
      where: { id: req.params.id, role: 'ADMIN' },
      include: { taskers: { where: { isActive: true } } },
    });

    if (!admin) return res.status(404).json({ error: 'Admin not found' });
    if (isProtectedDemoAccount(admin.email)) return res.status(403).json({ error: 'Demo accounts can\'t be deactivated.' });

    if (admin.taskers.length > 0) {
      return res.status(400).json({
        error: 'Cannot deactivate admin with active taskers. Deactivate or reassign their taskers first.',
        activeTaskers: admin.taskers.length,
      });
    }

    await prisma.user.update({
      where: { id: req.params.id },
      data: { isActive: false, deletedAt: new Date() },
    });

    res.json({ success: true, message: 'Admin deactivated' });
  } catch (error) {
    next(error);
  }
};

// ─── Global Analytics (Super Admin) ──────────────────────────
const getGlobalAnalytics = async (req, res, next) => {
  try {
    const [totalAdmins, totalTaskers, totalProjects, totalTasks, completed, inProgress, inReview, flagged, overdue] = await Promise.all([
      prisma.user.count({ where: { role: 'ADMIN', isActive: true, deletedAt: null } }),
      prisma.user.count({ where: { role: 'TASKER', isActive: true, deletedAt: null } }),
      prisma.project.count({ where: { deletedAt: null } }),
      prisma.task.count({ where: { deletedAt: null } }),
      prisma.task.count({ where: { deletedAt: null, status: 'COMPLETED' } }),
      prisma.task.count({ where: { deletedAt: null, status: 'IN_PROGRESS' } }),
      prisma.task.count({ where: { deletedAt: null, status: 'IN_REVIEW' } }),
      prisma.task.count({ where: { deletedAt: null, status: 'FLAGGED' } }),
      prisma.task.count({ where: { deletedAt: null, status: { notIn: ['COMPLETED', 'SKIPPED'] }, dueDate: { lt: new Date() } } }),
    ]);

    // Per-admin breakdown
    const admins = await prisma.user.findMany({
      where: { role: 'ADMIN', isActive: true, deletedAt: null },
      select: {
        id: true, name: true, avatar: true,
        _count: { select: { taskers: true } },
        taskers: {
          select: {
            assignedTasks: { where: { deletedAt: null }, select: { status: true } },
          },
        },
      },
    });

    const adminsOverview = admins.map(a => {
      const tasks = a.taskers.flatMap(t => t.assignedTasks);
      const total = tasks.length;
      const done = tasks.filter(t => t.status === 'COMPLETED').length;
      return {
        id: a.id, name: a.name, avatar: a.avatar,
        taskerCount: a._count.taskers, totalTasks: total, completedTasks: done,
        completionRate: total > 0 ? Math.round((done / total) * 100) : 0,
      };
    });

    res.json({
      totalAdmins, totalTaskers, totalProjects, totalTasks,
      completed, inProgress, inReview, flagged, overdue,
      completionRate: totalTasks > 0 ? Math.round((completed / totalTasks) * 100) : 0,
      adminsOverview,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { createAdmin, getAdmins, getAdmin, deactivateAdmin, getGlobalAnalytics };
