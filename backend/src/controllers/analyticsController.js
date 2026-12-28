const prisma = require('../utils/prisma');
const { canViewUser, clampDays } = require('../utils/access');

// Helper: get tasker IDs for scope filtering
const getTaskerIdsForUser = async (user) => {
  if (user.role === 'SUPER_ADMIN') return null; // null means no filter
  if (user.role === 'ADMIN') {
    const taskers = await prisma.user.findMany({
      where: { managerId: user.id, isActive: true, deletedAt: null },
      select: { id: true },
    });
    return taskers.map(t => t.id);
  }
  return [user.id]; // TASKER sees only their own
};

const buildTaskFilter = (taskerIds) => {
  const where = { deletedAt: null };
  if (taskerIds !== null) {
    where.assignedToId = { in: taskerIds };
  }
  return where;
};

const getOverview = async (req, res, next) => {
  try {
    const taskerIds = await getTaskerIdsForUser(req.user);
    const base = buildTaskFilter(taskerIds);

    const projectWhere = { deletedAt: null };
    if (req.user.role === 'ADMIN') projectWhere.createdById = req.user.id;
    if (req.user.role === 'TASKER') projectWhere.members = { some: { userId: req.user.id } };

    const taskerWhere = { role: 'TASKER', isActive: true, deletedAt: null };
    if (req.user.role === 'ADMIN') taskerWhere.managerId = req.user.id;

    const [totalProjects, totalTaskers, totalTasks, completed, assigned, inProgress, inReview, flagged, skipped, overdue] = await Promise.all([
      prisma.project.count({ where: projectWhere }),
      req.user.role === 'TASKER' ? 0 : prisma.user.count({ where: taskerWhere }),
      prisma.task.count({ where: base }),
      prisma.task.count({ where: { ...base, status: 'COMPLETED' } }),
      prisma.task.count({ where: { ...base, status: 'ASSIGNED' } }),
      prisma.task.count({ where: { ...base, status: 'IN_PROGRESS' } }),
      prisma.task.count({ where: { ...base, status: 'IN_REVIEW' } }),
      prisma.task.count({ where: { ...base, status: 'FLAGGED' } }),
      prisma.task.count({ where: { ...base, status: 'SKIPPED' } }),
      prisma.task.count({ where: { ...base, status: { notIn: ['COMPLETED', 'SKIPPED'] }, dueDate: { lt: new Date() } } }),
    ]);
    res.json({ totalProjects, totalTaskers, totalTasks, completed, assigned, inProgress, inReview, flagged, skipped, overdue });
  } catch (error) { next(error); }
};

const getTasksOverTime = async (req, res, next) => {
  try {
    const taskerIds = await getTaskerIdsForUser(req.user);
    const days = clampDays(req.query.days);
    const startDate = new Date(); startDate.setDate(startDate.getDate() - days);

    const where = { completedAt: { gte: startDate }, deletedAt: null, status: 'COMPLETED' };
    if (taskerIds !== null) where.assignedToId = { in: taskerIds };

    const tasks = await prisma.task.findMany({ where, select: { completedAt: true } });
    const dateMap = {};
    for (let i = 0; i < days; i++) { const d = new Date(); d.setDate(d.getDate() - (days - 1 - i)); dateMap[d.toISOString().split('T')[0]] = 0; }
    tasks.forEach((t) => { const key = t.completedAt.toISOString().split('T')[0]; if (dateMap[key] !== undefined) dateMap[key]++; });
    res.json({ data: Object.entries(dateMap).map(([date, count]) => ({ date, count })) });
  } catch (error) { next(error); }
};

const getByStatus = async (req, res, next) => {
  try {
    const taskerIds = await getTaskerIdsForUser(req.user);
    const statuses = ['ASSIGNED', 'IN_PROGRESS', 'IN_REVIEW', 'COMPLETED', 'FLAGGED', 'SKIPPED'];
    const base = buildTaskFilter(taskerIds);
    const counts = await Promise.all(statuses.map((s) => prisma.task.count({ where: { ...base, status: s } })));
    res.json({ data: statuses.map((status, i) => ({ status, count: counts[i] })) });
  } catch (error) { next(error); }
};

const getByPriority = async (req, res, next) => {
  try {
    const taskerIds = await getTaskerIdsForUser(req.user);
    const priorities = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];
    const base = buildTaskFilter(taskerIds);
    const counts = await Promise.all(priorities.map((p) => prisma.task.count({ where: { ...base, priority: p } })));
    res.json({ data: priorities.map((priority, i) => ({ priority, count: counts[i] })) });
  } catch (error) { next(error); }
};

const getByProject = async (req, res, next) => {
  try {
    const taskerIds = await getTaskerIdsForUser(req.user);
    const projectWhere = { deletedAt: null };
    if (req.user.role === 'ADMIN') projectWhere.createdById = req.user.id;
    if (req.user.role === 'TASKER') projectWhere.members = { some: { userId: req.user.id } };

    const taskFilter = {};
    if (taskerIds !== null) taskFilter.assignedToId = { in: taskerIds };

    const projects = await prisma.project.findMany({
      where: projectWhere,
      select: { id: true, name: true, tasks: { where: { deletedAt: null, ...taskFilter }, select: { status: true } } },
    });
    const data = projects.map((p) => {
      const total = p.tasks.length; const done = p.tasks.filter((t) => t.status === 'COMPLETED').length;
      return { id: p.id, name: p.name, total, done, percentage: total > 0 ? Math.round((done / total) * 100) : 0 };
    });
    res.json({ data });
  } catch (error) { next(error); }
};

const getTaskerPerformance = async (req, res, next) => {
  try {
    const taskerWhere = { role: 'TASKER', isActive: true, deletedAt: null };
    if (req.user.role === 'ADMIN') taskerWhere.managerId = req.user.id;
    if (req.user.role === 'TASKER') taskerWhere.id = req.user.id;

    const taskers = await prisma.user.findMany({
      where: taskerWhere,
      select: {
        id: true, name: true, avatar: true, dailyTarget: true,
        assignedTasks: { where: { deletedAt: null }, select: { status: true, dueDate: true, qualityScore: true, timeScore: true } },
      },
    });
    const data = taskers.map((t) => {
      const tasks = t.assignedTasks;
      const total = tasks.length;
      const completed = tasks.filter((tk) => tk.status === 'COMPLETED').length;
      const flagged = tasks.filter((tk) => tk.status === 'FLAGGED').length;
      const overdue = tasks.filter((tk) => !['COMPLETED', 'SKIPPED'].includes(tk.status) && tk.dueDate && tk.dueDate < new Date()).length;
      const scored = tasks.filter((tk) => tk.qualityScore != null);
      const avgQuality = scored.length > 0 ? Math.round(scored.reduce((s, tk) => s + tk.qualityScore, 0) / scored.length) : null;
      const timeScoredTasks = tasks.filter((tk) => tk.timeScore != null);
      const avgTimeScore = timeScoredTasks.length > 0 ? Math.round(timeScoredTasks.reduce((s, tk) => s + tk.timeScore, 0) / timeScoredTasks.length) : null;
      const approvalRate = (completed + flagged) > 0 ? Math.round((completed / (completed + flagged)) * 100) : null;
      return { id: t.id, name: t.name, avatar: t.avatar, dailyTarget: t.dailyTarget, total, completed, flagged, overdue, approvalRate, avgQuality, avgTimeScore };
    });
    res.json({ data });
  } catch (error) { next(error); }
};

const getTaskerTimeline = async (req, res, next) => {
  try {
    if (!(await canViewUser(req.user, req.params.id))) return res.status(403).json({ error: 'Access denied' });
    const days = clampDays(req.query.days);
    const startDate = new Date(); startDate.setDate(startDate.getDate() - days);
    const tasks = await prisma.task.findMany({
      where: { assignedToId: req.params.id, completedAt: { gte: startDate }, deletedAt: null, status: 'COMPLETED' },
      select: { completedAt: true, priority: true, qualityScore: true, timeScore: true },
    });
    const dateMap = {};
    for (let i = 0; i < days; i++) { const d = new Date(); d.setDate(d.getDate() - (days - 1 - i)); dateMap[d.toISOString().split('T')[0]] = 0; }
    tasks.forEach((t) => { const key = t.completedAt.toISOString().split('T')[0]; if (dateMap[key] !== undefined) dateMap[key]++; });
    res.json({ timeline: Object.entries(dateMap).map(([date, count]) => ({ date, count })), totalCompleted: tasks.length });
  } catch (error) { next(error); }
};

const getReviewMetrics = async (req, res, next) => {
  try {
    const taskerIds = await getTaskerIdsForUser(req.user);
    const base = buildTaskFilter(taskerIds);

    const [totalReviewed, approved, flaggedCount, inReview] = await Promise.all([
      prisma.task.count({ where: { ...base, reviewedAt: { not: null } } }),
      prisma.task.count({ where: { ...base, status: 'COMPLETED', reviewedAt: { not: null } } }),
      prisma.task.count({ where: { ...base, status: 'FLAGGED' } }),
      prisma.task.count({ where: { ...base, status: 'IN_REVIEW' } }),
    ]);
    const approvalRate = totalReviewed > 0 ? Math.round((approved / totalReviewed) * 100) : 0;

    const taskerWhere = { role: 'TASKER', isActive: true, deletedAt: null };
    if (req.user.role === 'ADMIN') taskerWhere.managerId = req.user.id;

    const taskers = await prisma.user.findMany({
      where: taskerWhere,
      select: {
        id: true, name: true,
        assignedTasks: { where: { deletedAt: null, status: 'FLAGGED' }, select: { id: true } },
      },
    });
    const mostFlagged = taskers.map((t) => ({ id: t.id, name: t.name, flaggedCount: t.assignedTasks.length }))
      .sort((a, b) => b.flaggedCount - a.flaggedCount)
      .slice(0, 5);

    res.json({ totalReviewed, approved, flaggedCount, inReview, approvalRate, mostFlagged });
  } catch (error) { next(error); }
};

const getProductivity = async (req, res, next) => {
  try {
    const taskerIds = await getTaskerIdsForUser(req.user);
    const days = parseInt(req.query.days) || 7;
    const startDate = new Date(); startDate.setDate(startDate.getDate() - days);

    const where = { deletedAt: null, completedAt: { gte: startDate }, status: 'COMPLETED' };
    if (taskerIds !== null) where.assignedToId = { in: taskerIds };

    const tasks = await prisma.task.findMany({
      where,
      select: { completedAt: true, estimatedMinutes: true, actualMinutes: true, assignedToId: true, qualityScore: true, timeScore: true },
    });

    const dailyMap = {};
    for (let i = 0; i < days; i++) { const d = new Date(); d.setDate(d.getDate() - (days - 1 - i)); dailyMap[d.toISOString().split('T')[0]] = 0; }
    tasks.forEach((t) => { const key = t.completedAt.toISOString().split('T')[0]; if (dailyMap[key] !== undefined) dailyMap[key]++; });

    const scored = tasks.filter((t) => t.qualityScore != null);
    const avgQuality = scored.length > 0 ? Math.round(scored.reduce((s, t) => s + t.qualityScore, 0) / scored.length) : 0;
    const timeScoredTasks = tasks.filter((t) => t.timeScore != null);
    const avgTimeScore = timeScoredTasks.length > 0 ? Math.round(timeScoredTasks.reduce((s, t) => s + t.timeScore, 0) / timeScoredTasks.length) : 0;

    res.json({
      daily: Object.entries(dailyMap).map(([date, count]) => ({ date, count })),
      totalCompleted: tasks.length,
      avgQuality,
      avgTimeScore,
    });
  } catch (error) { next(error); }
};

module.exports = { getOverview, getTasksOverTime, getByStatus, getByPriority, getByProject, getTaskerPerformance, getTaskerTimeline, getReviewMetrics, getProductivity };
