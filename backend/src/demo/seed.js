// Demo workspace: 1 Super Admin, 2 Admins with 5 Taskers each, 5 projects,
// 30+ tasks across every status, history and comments. Used by `npm run seed`
// and by the daily demo reset.
const bcrypt = require('bcryptjs');
const { SUPER_ADMIN, ADMINS, TASKERS } = require('./accounts');

// Every app table, children first. Truncating them all wipes the workspace.
const TABLES = [
  'status_history', 'comments', 'attachments', 'notifications', 'messages', 'conversations',
  'refresh_tokens', 'invite_tokens', 'password_reset_tokens', 'project_members', 'tasks', 'projects', 'users',
];

async function seedDemoData(prisma, log = () => {}) {
  const hashes = {};
  for (const pw of new Set([SUPER_ADMIN, ...ADMINS, ...TASKERS].map((a) => a.password))) {
    hashes[pw] = await bcrypt.hash(pw, 12);
  }
  const createUser = ({ password, ...rest }, extra = {}) =>
    prisma.user.create({ data: { ...rest, password: hashes[password], ...extra } });

  const superAdmin = await createUser(SUPER_ADMIN);
  const admin1 = await createUser(ADMINS[0], { createdById: superAdmin.id, dailyTarget: 15 });
  const admin2 = await createUser(ADMINS[1], { createdById: superAdmin.id, dailyTarget: 15 });
  const admin1Taskers = [];
  for (const t of TASKERS.slice(0, 5)) admin1Taskers.push(await createUser(t, { managerId: admin1.id, dailyTarget: 12 }));
  const admin2Taskers = [];
  for (const t of TASKERS.slice(5)) admin2Taskers.push(await createUser(t, { managerId: admin2.id, dailyTarget: 12 }));
  log(`users: 1 super admin, 2 admins, ${TASKERS.length} taskers`);

  const project = (id, name, description, owner) =>
    prisma.project.create({ data: { id, name, description, status: 'ACTIVE', createdById: owner.id } });
  const p1 = await project('proj-1', 'Website Redesign', 'Complete overhaul of the company website with modern design patterns and responsive layouts', admin1);
  const p2 = await project('proj-2', 'Mobile App v2', 'New version of the mobile application with enhanced UX and performance improvements', admin1);
  const p3 = await project('proj-3', 'API Platform', 'Build a robust REST API platform with rate limiting, caching, and documentation', admin1);
  const p4 = await project('proj-4', 'Marketing Dashboard', 'Analytics dashboard for the marketing team with real-time campaign metrics', admin2);
  const p5 = await project('proj-5', 'E-Commerce Portal', 'Full-stack e-commerce platform with payment integration and inventory management', admin2);

  await prisma.projectMember.createMany({
    data: [
      ...admin1Taskers.map((t) => ({ projectId: p1.id, userId: t.id })),
      ...admin1Taskers.map((t) => ({ projectId: p2.id, userId: t.id })),
      ...admin1Taskers.slice(0, 3).map((t) => ({ projectId: p3.id, userId: t.id })),
      ...admin2Taskers.map((t) => ({ projectId: p4.id, userId: t.id })),
      ...admin2Taskers.map((t) => ({ projectId: p5.id, userId: t.id })),
    ],
  });
  log('projects: 5 with members');

  const today = new Date();
  const d = (offset) => { const dt = new Date(today); dt.setDate(dt.getDate() + offset); return dt; };
  const dAgo = (offset) => { const dt = new Date(today); dt.setDate(dt.getDate() - offset); return dt; };
  const [alice, bob, charlie, diana, ethan] = admin1Taskers;
  const [fiona, george, hannah, ivan, julia] = admin2Taskers;

  const taskData = [
    // ── Admin 1 (Rahul) Project Tasks ──────────────────────
    // ASSIGNED
    { title: 'Design landing page hero section', category: 'Design', estimatedMinutes: 15, priority: 'HIGH', projectId: p1.id, assignedToId: alice.id, createdById: admin1.id, dueDate: d(2) },
    { title: 'Create API documentation', category: 'Documentation', estimatedMinutes: 10, priority: 'MEDIUM', projectId: p2.id, assignedToId: bob.id, createdById: admin1.id, dueDate: d(3) },
    { title: 'Update footer links', category: 'Frontend', estimatedMinutes: 5, priority: 'LOW', projectId: p1.id, assignedToId: charlie.id, createdById: admin1.id, dueDate: d(1) },
    { title: 'Write unit tests for auth module', category: 'Testing', estimatedMinutes: 15, priority: 'HIGH', projectId: p3.id, assignedToId: diana.id, createdById: admin1.id, dueDate: d(4) },

    // IN_PROGRESS
    { title: 'Build responsive nav component', status: 'IN_PROGRESS', category: 'Frontend', estimatedMinutes: 15, priority: 'HIGH', projectId: p1.id, assignedToId: alice.id, createdById: admin1.id, dueDate: d(1), startedAt: dAgo(0) },
    { title: 'Implement search API', status: 'IN_PROGRESS', category: 'Backend', estimatedMinutes: 10, priority: 'MEDIUM', projectId: p3.id, assignedToId: ethan.id, createdById: admin1.id, dueDate: d(2), startedAt: dAgo(0) },
    { title: 'User profile page', status: 'IN_PROGRESS', category: 'Frontend', estimatedMinutes: 12, priority: 'MEDIUM', projectId: p2.id, assignedToId: bob.id, createdById: admin1.id, dueDate: d(3), startedAt: dAgo(1) },

    // IN_REVIEW
    { title: 'Homepage mockup design', status: 'IN_REVIEW', category: 'Design', estimatedMinutes: 15, priority: 'HIGH', projectId: p1.id, assignedToId: alice.id, createdById: admin1.id, dueDate: d(0), startedAt: dAgo(2), submittedAt: dAgo(0) },
    { title: 'Mobile menu implementation', status: 'IN_REVIEW', category: 'Frontend', estimatedMinutes: 10, priority: 'HIGH', projectId: p2.id, assignedToId: charlie.id, createdById: admin1.id, dueDate: d(0), startedAt: dAgo(1), submittedAt: dAgo(0) },

    // COMPLETED — spread over last 30 days for chart data
    { title: 'Setup project structure', status: 'COMPLETED', category: 'DevOps', estimatedMinutes: 10, actualMinutes: 8, priority: 'HIGH', projectId: p1.id, assignedToId: alice.id, createdById: admin1.id, dueDate: dAgo(25), startedAt: dAgo(27), submittedAt: dAgo(26), completedAt: dAgo(25), reviewedAt: dAgo(25), qualityScore: 92, timeScore: 85 },
    { title: 'Database schema design', status: 'COMPLETED', category: 'Backend', estimatedMinutes: 15, actualMinutes: 12, priority: 'CRITICAL', projectId: p1.id, assignedToId: bob.id, createdById: admin1.id, dueDate: dAgo(22), startedAt: dAgo(24), submittedAt: dAgo(23), completedAt: dAgo(22), reviewedAt: dAgo(22), qualityScore: 95, timeScore: 90 },
    { title: 'Auth flow implementation', status: 'COMPLETED', category: 'Backend', estimatedMinutes: 15, actualMinutes: 18, priority: 'CRITICAL', projectId: p1.id, assignedToId: charlie.id, createdById: admin1.id, dueDate: dAgo(18), startedAt: dAgo(20), submittedAt: dAgo(19), completedAt: dAgo(18), reviewedAt: dAgo(18), qualityScore: 78, timeScore: 65 },
    { title: 'Setup CI/CD pipeline', status: 'COMPLETED', category: 'DevOps', estimatedMinutes: 10, actualMinutes: 9, priority: 'HIGH', projectId: p3.id, assignedToId: diana.id, createdById: admin1.id, dueDate: dAgo(15), startedAt: dAgo(17), submittedAt: dAgo(16), completedAt: dAgo(15), reviewedAt: dAgo(15), qualityScore: 88, timeScore: 92 },
    { title: 'Build login screen', status: 'COMPLETED', category: 'Frontend', estimatedMinutes: 10, actualMinutes: 11, priority: 'HIGH', projectId: p2.id, assignedToId: ethan.id, createdById: admin1.id, dueDate: dAgo(12), startedAt: dAgo(14), submittedAt: dAgo(13), completedAt: dAgo(12), reviewedAt: dAgo(12), qualityScore: 82, timeScore: 75 },
    { title: 'Design system tokens', status: 'COMPLETED', category: 'Design', estimatedMinutes: 8, actualMinutes: 7, priority: 'MEDIUM', projectId: p1.id, assignedToId: alice.id, createdById: admin1.id, dueDate: dAgo(8), startedAt: dAgo(10), submittedAt: dAgo(9), completedAt: dAgo(8), reviewedAt: dAgo(8), qualityScore: 96, timeScore: 88 },
    { title: 'API rate limiter', status: 'COMPLETED', category: 'Backend', estimatedMinutes: 12, actualMinutes: 14, priority: 'MEDIUM', projectId: p3.id, assignedToId: bob.id, createdById: admin1.id, dueDate: dAgo(5), startedAt: dAgo(7), submittedAt: dAgo(6), completedAt: dAgo(5), reviewedAt: dAgo(5), qualityScore: 85, timeScore: 70 },
    { title: 'Responsive grid layout', status: 'COMPLETED', category: 'Frontend', estimatedMinutes: 8, actualMinutes: 6, priority: 'LOW', projectId: p1.id, assignedToId: diana.id, createdById: admin1.id, dueDate: dAgo(2), startedAt: dAgo(4), submittedAt: dAgo(3), completedAt: dAgo(2), reviewedAt: dAgo(2), qualityScore: 90, timeScore: 95 },

    // FLAGGED
    { title: 'Payment gateway integration', status: 'FLAGGED', category: 'Backend', estimatedMinutes: 15, priority: 'CRITICAL', projectId: p2.id, assignedToId: ethan.id, createdById: admin1.id, dueDate: dAgo(2), startedAt: dAgo(5), submittedAt: dAgo(3), reviewedAt: dAgo(1), flagReason: 'Missing error handling for failed transactions. Please add retry logic.', revisionCount: 1, qualityScore: 35, timeScore: 50 },

    // SKIPPED
    { title: 'Legacy data migration script', status: 'SKIPPED', category: 'Backend', estimatedMinutes: 15, priority: 'LOW', projectId: p3.id, assignedToId: charlie.id, createdById: admin1.id, dueDate: dAgo(1) },

    // ── Admin 2 (Priya) Project Tasks ──────────────────────
    // ASSIGNED
    { title: 'Design marketing campaign page', category: 'Design', estimatedMinutes: 15, priority: 'HIGH', projectId: p4.id, assignedToId: fiona.id, createdById: admin2.id, dueDate: d(3) },
    { title: 'Product catalog API', category: 'Backend', estimatedMinutes: 12, priority: 'HIGH', projectId: p5.id, assignedToId: george.id, createdById: admin2.id, dueDate: d(4) },

    // IN_PROGRESS
    { title: 'Email template builder', status: 'IN_PROGRESS', category: 'Frontend', estimatedMinutes: 15, priority: 'MEDIUM', projectId: p4.id, assignedToId: hannah.id, createdById: admin2.id, dueDate: d(2), startedAt: dAgo(1) },
    { title: 'Shopping cart functionality', status: 'IN_PROGRESS', category: 'Backend', estimatedMinutes: 15, priority: 'CRITICAL', projectId: p5.id, assignedToId: ivan.id, createdById: admin2.id, dueDate: d(1), startedAt: dAgo(0) },

    // IN_REVIEW
    { title: 'Campaign analytics widgets', status: 'IN_REVIEW', category: 'Frontend', estimatedMinutes: 12, priority: 'HIGH', projectId: p4.id, assignedToId: julia.id, createdById: admin2.id, dueDate: d(0), startedAt: dAgo(2), submittedAt: dAgo(0) },

    // COMPLETED
    { title: 'Dashboard wireframes', status: 'COMPLETED', category: 'Design', estimatedMinutes: 10, actualMinutes: 9, priority: 'HIGH', projectId: p4.id, assignedToId: fiona.id, createdById: admin2.id, dueDate: dAgo(20), startedAt: dAgo(22), submittedAt: dAgo(21), completedAt: dAgo(20), reviewedAt: dAgo(20), qualityScore: 94, timeScore: 88 },
    { title: 'Product listing page', status: 'COMPLETED', category: 'Frontend', estimatedMinutes: 12, actualMinutes: 10, priority: 'HIGH', projectId: p5.id, assignedToId: george.id, createdById: admin2.id, dueDate: dAgo(15), startedAt: dAgo(17), submittedAt: dAgo(16), completedAt: dAgo(15), reviewedAt: dAgo(15), qualityScore: 87, timeScore: 82 },
    { title: 'User signup flow', status: 'COMPLETED', category: 'Backend', estimatedMinutes: 10, actualMinutes: 12, priority: 'CRITICAL', projectId: p5.id, assignedToId: hannah.id, createdById: admin2.id, dueDate: dAgo(10), startedAt: dAgo(12), submittedAt: dAgo(11), completedAt: dAgo(10), reviewedAt: dAgo(10), qualityScore: 80, timeScore: 68 },
    { title: 'SEO meta tags setup', status: 'COMPLETED', category: 'Frontend', estimatedMinutes: 5, actualMinutes: 4, priority: 'LOW', projectId: p4.id, assignedToId: ivan.id, createdById: admin2.id, dueDate: dAgo(7), startedAt: dAgo(8), submittedAt: dAgo(7), completedAt: dAgo(7), reviewedAt: dAgo(7), qualityScore: 91, timeScore: 95 },
    { title: 'Payment checkout page', status: 'COMPLETED', category: 'Frontend', estimatedMinutes: 15, actualMinutes: 16, priority: 'CRITICAL', projectId: p5.id, assignedToId: julia.id, createdById: admin2.id, dueDate: dAgo(3), startedAt: dAgo(6), submittedAt: dAgo(4), completedAt: dAgo(3), reviewedAt: dAgo(3), qualityScore: 76, timeScore: 60 },

    // FLAGGED
    { title: 'Email notification service', status: 'FLAGGED', category: 'Backend', estimatedMinutes: 10, priority: 'HIGH', projectId: p4.id, assignedToId: george.id, createdById: admin2.id, dueDate: dAgo(1), startedAt: dAgo(4), submittedAt: dAgo(2), reviewedAt: dAgo(0), flagReason: 'Email templates not rendering correctly on Outlook. Fix HTML compatibility.', revisionCount: 1, qualityScore: 40, timeScore: 55 },

    // Overdue (assigned but past due date)
    { title: 'Inventory sync module', category: 'Backend', estimatedMinutes: 15, priority: 'HIGH', projectId: p5.id, assignedToId: fiona.id, createdById: admin2.id, dueDate: dAgo(3) },
  ];

  const tasks = [];
  for (const t of taskData) tasks.push(await prisma.task.create({ data: { ...t, status: t.status || 'ASSIGNED' } }));
  log(`tasks: ${tasks.length}`);

  // Status history that matches where each task ended up.
  const history = [];
  for (const task of tasks) {
    const creator = task.createdById;
    const worker = task.assignedToId || creator;
    const step = (fromStatus, toStatus, changedById) => history.push({ taskId: task.id, fromStatus, toStatus, changedById });
    step('NONE', 'ASSIGNED', creator);
    if (['IN_PROGRESS', 'IN_REVIEW', 'COMPLETED', 'FLAGGED'].includes(task.status)) step('ASSIGNED', 'IN_PROGRESS', worker);
    if (['IN_REVIEW', 'COMPLETED', 'FLAGGED'].includes(task.status)) step('IN_PROGRESS', 'IN_REVIEW', worker);
    if (task.status === 'COMPLETED') step('IN_REVIEW', 'COMPLETED', creator);
    if (task.status === 'FLAGGED') step('IN_REVIEW', 'FLAGGED', creator);
  }
  await prisma.statusHistory.createMany({ data: history });

  const commentsData = [
    { taskId: tasks[0].id, userId: alice.id, content: 'Working on the hero section, will have mockup ready by EOD.' },
    { taskId: tasks[0].id, userId: admin1.id, content: 'Make sure to use the new brand colors from the design system.' },
    { taskId: tasks[4].id, userId: alice.id, content: 'Nav component is looking great, testing across breakpoints now.' },
    { taskId: tasks[7].id, userId: admin1.id, content: 'The mockup looks solid. A few minor alignment issues — submitting feedback.' },
    { taskId: tasks[17].id, userId: ethan.id, content: 'Payment flow is complex. Need more time to handle edge cases.' },
    { taskId: tasks[17].id, userId: admin1.id, content: 'Focus on error handling first. We cannot ship without proper retry logic.' },
    { taskId: tasks[20].id, userId: fiona.id, content: 'Campaign page draft is ready for initial review.' },
    { taskId: tasks[24].id, userId: julia.id, content: 'Analytics widgets are responsive and pulling live data.' },
  ];
  await prisma.comment.createMany({ data: commentsData });
  log(`history and ${commentsData.length} comments`);

  return { users: 3 + TASKERS.length, projects: 5, tasks: tasks.length };
}

// The Postgres schema Prisma is pointed at (?schema= in the URL, default public).
// Raw SQL must name it: Prisma qualifies its own queries, not raw ones.
function currentSchema() {
  const schema = new URL(process.env.DATABASE_URL).searchParams.get('schema') || 'public';
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(schema)) throw new Error(`Unexpected schema name: ${schema}`);
  return schema;
}

// Wipes every table and reseeds, in one transaction: if seeding fails, the old data stays.
async function resetDemoData(prisma, log) {
  const schema = currentSchema();
  return prisma.$transaction(async (tx) => {
    await tx.$executeRawUnsafe(`TRUNCATE ${TABLES.map((t) => `"${schema}"."${t}"`).join(', ')} CASCADE`);
    return seedDemoData(tx, log);
  }, { maxWait: 10000, timeout: 120000 });
}

module.exports = { seedDemoData, resetDemoData };
