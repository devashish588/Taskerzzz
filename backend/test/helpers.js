// Test setup: points Prisma at an isolated `taskerzz_test` schema, so the
// tests never touch real data. Call prepareTestEnv() before requiring the app.
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const bcrypt = require('bcryptjs');

const TEST_SCHEMA = 'taskerzz_test';
const PASSWORD = 'test-password';

function testDatabaseUrl() {
  const base = process.env.TEST_DATABASE_URL || process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  if (!base) throw new Error('Set TEST_DATABASE_URL (or DATABASE_URL) to run the tests');
  const url = new URL(base);
  url.searchParams.set('schema', TEST_SCHEMA);
  return url.toString();
}

function prepareTestEnv() {
  const url = testDatabaseUrl();
  process.env.DATABASE_URL = url;
  process.env.DATABASE_URL_UNPOOLED = url;
  process.env.JWT_SECRET = 'test-access-secret';
  process.env.JWT_REFRESH_SECRET = 'test-refresh-secret';
  process.env.CRON_SECRET = 'test-cron-secret';
  process.env.NODE_ENV = 'test';
  delete process.env.DEMO_MODE;

  // Creates the test schema's tables if they are missing; never resets anything.
  execFileSync('npx', ['prisma', 'db', 'push', '--skip-generate'], {
    cwd: path.join(__dirname, '..'),
    env: process.env,
    stdio: 'pipe',
    shell: process.platform === 'win32',
  });
}

const TABLES = [
  'status_history', 'comments', 'attachments', 'notifications', 'messages', 'conversations',
  'refresh_tokens', 'invite_tokens', 'password_reset_tokens', 'project_members', 'tasks', 'projects', 'users',
];

async function resetTestData(prisma) {
  const list = TABLES.map((t) => `"${TEST_SCHEMA}"."${t}"`).join(', ');
  await prisma.$executeRawUnsafe(`TRUNCATE ${list} CASCADE`);
}

// Two admins, each with one tasker, one project and one task in review.
async function createFixtures(prisma) {
  await resetTestData(prisma);
  const password = await bcrypt.hash(PASSWORD, 4);
  const user = (data) => prisma.user.create({ data: { password, ...data } });

  const superAdmin = await user({ name: 'Super', email: 'super@test.dev', role: 'SUPER_ADMIN' });
  const adminA = await user({ name: 'Admin A', email: 'admin-a@test.dev', role: 'ADMIN', createdById: superAdmin.id });
  const adminB = await user({ name: 'Admin B', email: 'admin-b@test.dev', role: 'ADMIN', createdById: superAdmin.id });
  const taskerA = await user({ name: 'Tasker A', email: 'tasker-a@test.dev', role: 'TASKER', managerId: adminA.id });
  const taskerB = await user({ name: 'Tasker B', email: 'tasker-b@test.dev', role: 'TASKER', managerId: adminB.id });

  const project = (name, owner, member) => prisma.project.create({
    data: { name, createdById: owner.id, members: { create: { userId: member.id } } },
  });
  const projectA = await project('Project A', adminA, taskerA);
  const projectB = await project('Project B', adminB, taskerB);

  const task = (title, proj, owner, assignee) => prisma.task.create({
    data: { title, projectId: proj.id, createdById: owner.id, assignedToId: assignee.id, status: 'IN_REVIEW', startedAt: new Date() },
  });
  const taskA = await task('Task A', projectA, adminA, taskerA);
  const taskB = await task('Task B', projectB, adminB, taskerB);

  const commentB = await prisma.comment.create({ data: { taskId: taskB.id, userId: taskerB.id, content: 'note from B' } });
  const notificationB = await prisma.notification.create({ data: { userId: taskerB.id, message: 'private to tasker B' } });
  const messageB = await prisma.message.create({ data: { fromId: adminB.id, toId: taskerB.id, content: 'hello B' } });

  return { superAdmin, adminA, adminB, taskerA, taskerB, projectA, projectB, taskA, taskB, commentB, notificationB, messageB };
}

// Logs in through the real endpoint and returns a supertest agent with the bearer token set.
async function loginAs(request, app, user) {
  const res = await request(app).post('/api/auth/login').send({ email: user.email, password: PASSWORD });
  if (res.status !== 200) throw new Error(`login failed for ${user.email}: ${res.status}`);
  const token = res.body.token;
  const as = (method, url) => request(app)[method](url).set('Authorization', `Bearer ${token}`);
  return {
    get: (url) => as('get', url),
    post: (url) => as('post', url),
    put: (url) => as('put', url),
    patch: (url) => as('patch', url),
    delete: (url) => as('delete', url),
  };
}

module.exports = { prepareTestEnv, createFixtures, resetTestData, loginAs, PASSWORD };
