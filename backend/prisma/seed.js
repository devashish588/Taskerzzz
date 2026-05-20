const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding Taskerzz database...\n');

  const superAdminPassword = await bcrypt.hash('SuperAdmin@123', 12);
  const adminPassword = await bcrypt.hash('admin123', 12);
  const taskerPassword = await bcrypt.hash('tasker123', 12);

  // ── Super Admin ─────────────────────────────────────────────
  const superAdmin = await prisma.user.upsert({
    where: { email: 'superadmin@taskflow.com' },
    update: { password: superAdminPassword, role: 'SUPER_ADMIN', isActive: true },
    create: { name: 'Super Admin', email: 'superadmin@taskflow.com', password: superAdminPassword, role: 'SUPER_ADMIN' },
  });
  console.log('  ✓ Super Admin created');

  // ── Admins ──────────────────────────────────────────────────
  const admin1 = await prisma.user.upsert({
    where: { email: 'admin@taskerzz.com' },
    update: { password: adminPassword, role: 'ADMIN', isActive: true, createdById: superAdmin.id },
    create: { name: 'Rahul Sharma', email: 'admin@taskerzz.com', password: adminPassword, role: 'ADMIN', createdById: superAdmin.id, dailyTarget: 15 },
  });

  const admin2 = await prisma.user.upsert({
    where: { email: 'priya.admin@taskerzz.com' },
    update: { password: adminPassword, role: 'ADMIN', isActive: true, createdById: superAdmin.id },
    create: { name: 'Priya Patel', email: 'priya.admin@taskerzz.com', password: adminPassword, role: 'ADMIN', createdById: superAdmin.id, dailyTarget: 15 },
  });
  console.log('  ✓ 2 Admins created');

  // ── Taskers for Admin 1 (Rahul) ─────────────────────────────
  const taskerData1 = [
    { name: 'Alice Johnson', email: 'alice@taskerzz.com' },
    { name: 'Bob Smith', email: 'bob@taskerzz.com' },
    { name: 'Charlie Davis', email: 'charlie@taskerzz.com' },
    { name: 'Diana Wilson', email: 'diana@taskerzz.com' },
    { name: 'Ethan Brown', email: 'ethan@taskerzz.com' },
  ];

  const admin1Taskers = [];
  for (const td of taskerData1) {
    const t = await prisma.user.upsert({
      where: { email: td.email },
      update: { password: taskerPassword, isActive: true, managerId: admin1.id },
      create: { ...td, password: taskerPassword, role: 'TASKER', managerId: admin1.id, dailyTarget: 12 },
    });
    admin1Taskers.push(t);
  }

  // ── Taskers for Admin 2 (Priya) ─────────────────────────────
  const taskerData2 = [
    { name: 'Fiona Chen', email: 'fiona@taskerzz.com' },
    { name: 'George Kumar', email: 'george@taskerzz.com' },
    { name: 'Hannah Lee', email: 'hannah@taskerzz.com' },
    { name: 'Ivan Morales', email: 'ivan@taskerzz.com' },
    { name: 'Julia Roberts', email: 'julia@taskerzz.com' },
  ];

  const admin2Taskers = [];
  for (const td of taskerData2) {
    const t = await prisma.user.upsert({
      where: { email: td.email },
      update: { password: taskerPassword, isActive: true, managerId: admin2.id },
      create: { ...td, password: taskerPassword, role: 'TASKER', managerId: admin2.id, dailyTarget: 12 },
    });
    admin2Taskers.push(t);
  }
  console.log('  ✓ 10 Taskers created (5 per admin)');

  // ── Projects ────────────────────────────────────────────────
  const p1 = await prisma.project.upsert({
    where: { id: 'proj-1' }, update: {},
    create: { id: 'proj-1', name: 'Website Redesign', description: 'Complete overhaul of the company website with modern design patterns and responsive layouts', status: 'ACTIVE', createdById: admin1.id },
  });
  const p2 = await prisma.project.upsert({
    where: { id: 'proj-2' }, update: {},
    create: { id: 'proj-2', name: 'Mobile App v2', description: 'New version of the mobile application with enhanced UX and performance improvements', status: 'ACTIVE', createdById: admin1.id },
  });
  const p3 = await prisma.project.upsert({
    where: { id: 'proj-3' }, update: {},
    create: { id: 'proj-3', name: 'API Platform', description: 'Build a robust REST API platform with rate limiting, caching, and documentation', status: 'ACTIVE', createdById: admin1.id },
  });
  const p4 = await prisma.project.upsert({
    where: { id: 'proj-4' }, update: {},
    create: { id: 'proj-4', name: 'Marketing Dashboard', description: 'Analytics dashboard for the marketing team with real-time campaign metrics', status: 'ACTIVE', createdById: admin2.id },
  });
  const p5 = await prisma.project.upsert({
    where: { id: 'proj-5' }, update: {},
    create: { id: 'proj-5', name: 'E-Commerce Portal', description: 'Full-stack e-commerce platform with payment integration and inventory management', status: 'ACTIVE', createdById: admin2.id },
  });
  console.log('  ✓ 5 Projects created');

  // ── Project Members ─────────────────────────────────────────
  const memberPairs = [
    ...admin1Taskers.map(t => [p1.id, t.id]),
    ...admin1Taskers.map(t => [p2.id, t.id]),
    ...admin1Taskers.slice(0, 3).map(t => [p3.id, t.id]),
    ...admin2Taskers.map(t => [p4.id, t.id]),
    ...admin2Taskers.map(t => [p5.id, t.id]),
  ];

  for (const [pId, uId] of memberPairs) {
    await prisma.projectMember.upsert({
      where: { projectId_userId: { projectId: pId, userId: uId } },
      update: {},
      create: { projectId: pId, userId: uId },
    });
  }
  console.log('  ✓ Project members assigned');

  // ── Tasks ───────────────────────────────────────────────────
  const today = new Date();
  const d = (offset) => { const dt = new Date(today); dt.setDate(dt.getDate() + offset); return dt; };
  const dAgo = (offset) => { const dt = new Date(today); dt.setDate(dt.getDate() - offset); return dt; };

  const existingTaskCount = await prisma.task.count();
  if (existingTaskCount > 0) {
    console.log(`  ⏭ ${existingTaskCount} tasks already exist, skipping task seed`);
  } else {
    const [alice, bob, charlie, diana, ethan] = admin1Taskers;
    const [fiona, george, hannah, ivan, julia] = admin2Taskers;

    const tasks = [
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

    const createdTasks = [];
    for (const t of tasks) {
      const task = await prisma.task.create({
        data: { ...t, status: t.status || 'ASSIGNED' },
      });
      createdTasks.push(task);
    }

    console.log(`  ✓ ${createdTasks.length} Tasks created across all statuses`);

    // ── Status History ──────────────────────────────────────────
    for (const task of createdTasks) {
      const creator = task.createdById;
      // Initial assignment
      await prisma.statusHistory.create({
        data: { taskId: task.id, fromStatus: 'NONE', toStatus: 'ASSIGNED', changedById: creator },
      });

      if (['IN_PROGRESS', 'IN_REVIEW', 'COMPLETED', 'FLAGGED'].includes(task.status)) {
        await prisma.statusHistory.create({
          data: { taskId: task.id, fromStatus: 'ASSIGNED', toStatus: 'IN_PROGRESS', changedById: task.assignedToId || creator },
        });
      }
      if (['IN_REVIEW', 'COMPLETED', 'FLAGGED'].includes(task.status)) {
        await prisma.statusHistory.create({
          data: { taskId: task.id, fromStatus: 'IN_PROGRESS', toStatus: 'IN_REVIEW', changedById: task.assignedToId || creator },
        });
      }
      if (task.status === 'COMPLETED') {
        await prisma.statusHistory.create({
          data: { taskId: task.id, fromStatus: 'IN_REVIEW', toStatus: 'COMPLETED', changedById: creator },
        });
      }
      if (task.status === 'FLAGGED') {
        await prisma.statusHistory.create({
          data: { taskId: task.id, fromStatus: 'IN_REVIEW', toStatus: 'FLAGGED', changedById: creator },
        });
      }
    }
    console.log('  ✓ Status history entries created');

    // ── Comments ──────────────────────────────────────────────
    const commentsData = [
      { taskId: createdTasks[0].id, userId: alice.id, content: 'Working on the hero section, will have mockup ready by EOD.' },
      { taskId: createdTasks[0].id, userId: admin1.id, content: 'Make sure to use the new brand colors from the design system.' },
      { taskId: createdTasks[4].id, userId: alice.id, content: 'Nav component is looking great, testing across breakpoints now.' },
      { taskId: createdTasks[7].id, userId: admin1.id, content: 'The mockup looks solid. A few minor alignment issues — submitting feedback.' },
      { taskId: createdTasks[17].id, userId: ethan.id, content: 'Payment flow is complex. Need more time to handle edge cases.' },
      { taskId: createdTasks[17].id, userId: admin1.id, content: 'Focus on error handling first. We cannot ship without proper retry logic.' },
      { taskId: createdTasks[20].id, userId: fiona.id, content: 'Campaign page draft is ready for initial review.' },
      { taskId: createdTasks[24].id, userId: julia.id, content: 'Analytics widgets are responsive and pulling live data.' },
    ];

    for (const c of commentsData) {
      await prisma.comment.create({ data: c });
    }
    console.log('  ✓ Comments created');
  }

  console.log('\n🎉 Seed completed!');
  console.log('  ┌────────────────────────────────────────────────────────────┐');
  console.log('  │  Super Admin: superadmin@taskflow.com / SuperAdmin@123    │');
  console.log('  │  Admin 1:     admin@taskerzz.com / admin123              │');
  console.log('  │  Admin 2:     priya.admin@taskerzz.com / admin123        │');
  console.log('  │  Taskers:     alice@taskerzz.com / tasker123 (and 9 more)│');
  console.log('  └────────────────────────────────────────────────────────────┘');
}

main()
  .catch((e) => { console.error('Seed failed:', e); process.exit(1); })
  .finally(() => prisma.$disconnect());
