// Public demo safeguards (DEMO_MODE=true) and the daily reset endpoint.
const { describe, it, before, after, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { prepareTestEnv, createFixtures, loginAs, PASSWORD } = require('./helpers');

prepareTestEnv();
const request = require('supertest');
const bcrypt = require('bcryptjs');
const app = require('../src/app');
const prisma = require('../src/utils/prisma');

let f;
let demoAdmin;

before(async () => {
  f = await createFixtures(prisma);
  // A user with one of the public demo emails.
  demoAdmin = await prisma.user.create({
    data: { name: 'Rahul Sharma', email: 'admin@taskerzz.com', password: await bcrypt.hash(PASSWORD, 4), role: 'ADMIN' },
  });
});

afterEach(() => { delete process.env.DEMO_MODE; });

after(async () => {
  await prisma.$disconnect();
});

describe('demo mode', () => {
  it('stops anyone from locking or hijacking a demo account', async () => {
    process.env.DEMO_MODE = 'true';
    const superAdmin = await loginAs(request, app, f.superAdmin);
    const demo = await loginAs(request, app, demoAdmin);

    assert.equal((await superAdmin.delete(`/api/users/${demoAdmin.id}`)).status, 403);
    assert.equal((await superAdmin.put(`/api/users/${demoAdmin.id}`).send({ role: 'TASKER' })).status, 403);
    assert.equal((await superAdmin.delete(`/api/super-admin/admins/${demoAdmin.id}`)).status, 403);
    assert.equal((await demo.put(`/api/users/${demoAdmin.id}`).send({ password: 'new-password-1' })).status, 403);

    const after = await prisma.user.findUnique({ where: { id: demoAdmin.id } });
    assert.equal(after.isActive, true);
    assert.equal(after.role, 'ADMIN');
    assert.equal(after.password, demoAdmin.password);
  });

  it('still lets demo accounts rename themselves', async () => {
    process.env.DEMO_MODE = 'true';
    const demo = await loginAs(request, app, demoAdmin);
    const res = await demo.put(`/api/users/${demoAdmin.id}`).send({ name: 'Rahul S.' });
    assert.equal(res.status, 200);
  });

  it('allows normal account changes when demo mode is off', async () => {
    const superAdmin = await loginAs(request, app, f.superAdmin);
    const res = await superAdmin.put(`/api/users/${f.taskerA.id}`).send({ isActive: false });
    assert.equal(res.status, 200);
  });
});

describe('daily reset endpoint', () => {
  it('does not exist outside demo mode', async () => {
    const res = await request(app).get('/api/cron/reset-demo').set('Authorization', `Bearer ${process.env.CRON_SECRET}`);
    assert.equal(res.status, 404);
  });

  it('rejects calls without the cron secret', async () => {
    process.env.DEMO_MODE = 'true';
    assert.equal((await request(app).get('/api/cron/reset-demo')).status, 401);
    assert.equal((await request(app).get('/api/cron/reset-demo').set('Authorization', 'Bearer wrong')).status, 401);
  });

  it('wipes the workspace and reseeds the demo data', async () => {
    process.env.DEMO_MODE = 'true';
    const res = await request(app).get('/api/cron/reset-demo').set('Authorization', `Bearer ${process.env.CRON_SECRET}`);
    assert.equal(res.status, 200, JSON.stringify(res.body));
    assert.equal(res.body.ok, true);

    assert.equal(await prisma.user.count({ where: { email: 'tasker-a@test.dev' } }), 0, 'old data should be gone');
    assert.equal(await prisma.user.count(), 13);
    assert.equal(await prisma.project.count(), 5);
    assert.ok((await prisma.task.count()) >= 30);

    const login = await request(app).post('/api/auth/login').send({ email: 'superadmin@taskerzz.com', password: 'SuperAdmin@123' });
    assert.equal(login.status, 200);
    assert.equal(login.body.user.role, 'SUPER_ADMIN');
  });
});
