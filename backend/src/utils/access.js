// Who may see or change what. One place for the team boundaries:
//   SUPER_ADMIN - everything
//   ADMIN       - their own projects, their own taskers, and tasks in either
//   TASKER      - themselves, tasks assigned to them, projects they belong to
const prisma = require('./prisma');

const isSuperAdmin = (user) => user.role === 'SUPER_ADMIN';
const isAdmin = (user) => user.role === 'ADMIN';

async function isOwnTasker(admin, userId) {
  if (!userId) return false;
  const tasker = await prisma.user.findFirst({ where: { id: userId, managerId: admin.id }, select: { id: true } });
  return Boolean(tasker);
}

// Viewing a user record: yourself, or someone you manage.
async function canViewUser(actor, userId) {
  if (isSuperAdmin(actor) || actor.id === userId) return true;
  return isAdmin(actor) && isOwnTasker(actor, userId);
}

// Changing someone else's account (deactivate, targets, name): never yourself here.
async function canManageUser(actor, userId) {
  if (actor.id === userId) return false;
  if (isSuperAdmin(actor)) return true;
  return isAdmin(actor) && isOwnTasker(actor, userId);
}

// project needs { id, createdById }.
async function canAccessProject(actor, project) {
  if (!project) return false;
  if (isSuperAdmin(actor)) return true;
  if (isAdmin(actor)) return project.createdById === actor.id;
  const member = await prisma.projectMember.findFirst({ where: { projectId: project.id, userId: actor.id }, select: { id: true } });
  return Boolean(member);
}

// task needs { assignedToId, project: { createdById } }.
async function canAccessTask(actor, task) {
  if (!task) return false;
  if (isSuperAdmin(actor)) return true;
  if (isAdmin(actor)) return task.project?.createdById === actor.id || isOwnTasker(actor, task.assignedToId);
  return task.assignedToId === actor.id;
}

// Loads a live task the actor may access, or null.
async function findAccessibleTask(actor, id) {
  const task = await prisma.task.findFirst({
    where: { id, deletedAt: null },
    include: { project: { select: { id: true, createdById: true } } },
  });
  return (await canAccessTask(actor, task)) ? task : null;
}

// Loads a live project the actor may access, or null.
async function findAccessibleProject(actor, id) {
  const project = await prisma.project.findFirst({ where: { id, deletedAt: null }, select: { id: true, createdById: true } });
  return (await canAccessProject(actor, project)) ? project : null;
}

// Who a task may be assigned to by this actor.
async function canAssignTo(actor, userId) {
  if (!userId) return true;
  if (isSuperAdmin(actor)) return true;
  if (isAdmin(actor)) return userId === actor.id || isOwnTasker(actor, userId);
  return userId === actor.id;
}

// Clamp a ?days= query so a huge value can't spin the date loops.
const clampDays = (value, fallback = 30) => Math.min(Math.max(parseInt(value, 10) || fallback, 1), 365);

module.exports = {
  isSuperAdmin, isAdmin, isOwnTasker,
  canViewUser, canManageUser, canAccessProject, canAccessTask, canAssignTo,
  findAccessibleTask, findAccessibleProject, clampDays,
};
