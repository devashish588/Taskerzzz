// Role and team boundaries: an admin only reaches their own team, a tasker only
// their own work, and nobody below Super Admin can escalate or take over accounts.
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { prepareTestEnv, createFixtures, loginAs } = require('./helpers');

prepareTestEnv();
const request = require('supertest');
const app = require('../src/app');
const prisma = require('../src/utils/prisma');

const denied = (res) => assert.ok([403, 404].includes(res.status), `expected 403/404, got ${res.status}`);

let f;
let as;

before(async () => {
  f = await createFixtures(prisma);
  as = {
    superAdmin: await loginAs(request, app, f.superAdmin),
    adminA: await loginAs(request, app, f.adminA),
    adminB: await loginAs(request, app, f.adminB),
    taskerA: await loginAs(request, app, f.taskerA),
    taskerB: await loginAs(request, app, f.taskerB),
  };
});

after(async () => {
  await prisma.$disconnect();
});

describe('tasks', () => {
  it('lets an admin open their own team task', async () => {
    const res = await as.adminA.get(`/api/tasks/${f.taskA.id}`);
    assert.equal(res.status, 200);
  });

  it('lets the super admin open any task', async () => {
    const res = await as.superAdmin.get(`/api/tasks/${f.taskB.id}`);
    assert.equal(res.status, 200);
  });

  it("blocks an admin from another team's task", async () => {
    denied(await as.adminB.get(`/api/tasks/${f.taskA.id}`));
    denied(await as.adminB.put(`/api/tasks/${f.taskA.id}`).send({ title: 'hijacked' }));
    denied(await as.adminB.put(`/api/tasks/${f.taskA.id}/review`).send({ action: 'approve' }));
    denied(await as.adminB.delete(`/api/tasks/${f.taskA.id}`));

    const task = await prisma.task.findUnique({ where: { id: f.taskA.id } });
    assert.equal(task.title, 'Task A');
    assert.equal(task.status, 'IN_REVIEW');
    assert.equal(task.deletedAt, null);
  });

  it("blocks an admin from assigning a task to another team's tasker", async () => {
    denied(await as.adminA.put(`/api/tasks/${f.taskA.id}`).send({ assignedToId: f.taskerB.id }));
    denied(await as.adminA.post('/api/tasks').send({ title: 'x', projectId: f.projectA.id, assignedToId: f.taskerB.id }));
  });

  it("blocks creating a task in a project you can't access", async () => {
    denied(await as.taskerA.post('/api/tasks').send({ title: 'x', projectId: f.projectB.id }));
    denied(await as.adminA.post('/api/tasks').send({ title: 'x', projectId: f.projectB.id }));
  });

  it('still lets an admin review their own team task', async () => {
    const res = await as.adminA.put(`/api/tasks/${f.taskA.id}/review`).send({ action: 'flag', flagReason: 'redo' });
    assert.equal(res.status, 200);
    assert.equal(res.body.task.status, 'FLAGGED');
  });
});

describe('projects', () => {
  it("blocks an admin from another team's project", async () => {
    denied(await as.adminB.get(`/api/projects/${f.projectA.id}`));
    denied(await as.adminB.put(`/api/projects/${f.projectA.id}`).send({ name: 'hijacked' }));
    denied(await as.adminB.delete(`/api/projects/${f.projectA.id}`));
    denied(await as.adminB.post(`/api/projects/${f.projectA.id}/members`).send({ userId: f.taskerB.id }));
    denied(await as.adminB.delete(`/api/projects/${f.projectA.id}/members/${f.taskerA.id}`));

    const project = await prisma.project.findUnique({ where: { id: f.projectA.id }, include: { members: true } });
    assert.equal(project.name, 'Project A');
    assert.equal(project.deletedAt, null);
    assert.equal(project.members.length, 1);
  });

  it('lets an admin open their own project', async () => {
    const res = await as.adminA.get(`/api/projects/${f.projectA.id}`);
    assert.equal(res.status, 200);
  });
});

describe('comments', () => {
  it("blocks reading or writing comments on a task you can't access", async () => {
    denied(await as.taskerA.get(`/api/tasks/${f.taskB.id}/comments`));
    denied(await as.adminA.get(`/api/tasks/${f.taskB.id}/comments`));
    denied(await as.adminA.post(`/api/tasks/${f.taskB.id}/comments`).send({ content: 'x' }));
  });

  it("blocks an admin from deleting another team's comment", async () => {
    denied(await as.adminA.delete(`/api/comments/${f.commentB.id}`));
    assert.ok(await prisma.comment.findUnique({ where: { id: f.commentB.id } }));
  });
});

describe('users', () => {
  it('blocks an admin from promoting themselves', async () => {
    await as.adminA.put(`/api/users/${f.adminA.id}`).send({ role: 'SUPER_ADMIN' });
    const me = await prisma.user.findUnique({ where: { id: f.adminA.id } });
    assert.equal(me.role, 'ADMIN');
  });

  it("blocks an admin from changing someone else's password", async () => {
    denied(await as.adminA.put(`/api/users/${f.superAdmin.id}`).send({ password: 'pwned-123' }));
    denied(await as.adminA.put(`/api/users/${f.taskerB.id}`).send({ password: 'pwned-123' }));
    const sa = await prisma.user.findUnique({ where: { id: f.superAdmin.id } });
    assert.equal(sa.password, f.superAdmin.password);
  });

  it('blocks an admin from deactivating people outside their team', async () => {
    denied(await as.adminA.delete(`/api/users/${f.superAdmin.id}`));
    denied(await as.adminA.delete(`/api/users/${f.taskerB.id}`));
    denied(await as.adminA.put(`/api/users/${f.taskerB.id}`).send({ isActive: false }));
    const [sa, tb] = await Promise.all([
      prisma.user.findUnique({ where: { id: f.superAdmin.id } }),
      prisma.user.findUnique({ where: { id: f.taskerB.id } }),
    ]);
    assert.equal(sa.isActive, true);
    assert.equal(tb.isActive, true);
  });

  it("blocks an admin from viewing or targeting another team's tasker", async () => {
    denied(await as.adminA.get(`/api/users/${f.taskerB.id}`));
    denied(await as.adminA.get(`/api/users/${f.taskerB.id}/stats`));
    denied(await as.adminA.put(`/api/users/${f.taskerB.id}/daily-target`).send({ dailyTarget: 1 }));
    denied(await as.adminA.get(`/api/analytics/tasker/${f.taskerB.id}/timeline`));
  });

  it('lets an admin view their own tasker', async () => {
    const res = await as.adminA.get(`/api/users/${f.taskerA.id}`);
    assert.equal(res.status, 200);
  });
});

describe('messages and notifications', () => {
  it('only returns your own notifications', async () => {
    const res = await as.taskerA.get('/api/notifications');
    assert.equal(res.status, 200);
    assert.ok(res.body.data.every((n) => n.userId === f.taskerA.id), 'saw someone else\'s notification');
  });

  it('sends and lists messages', async () => {
    const sent = await as.taskerA.post('/api/messages/send').send({ toId: f.adminA.id, content: 'hi boss' });
    assert.equal(sent.status, 201);
    const inbox = await as.adminA.get(`/api/messages/conversation/${f.taskerA.id}`);
    assert.equal(inbox.status, 200);
    assert.ok(inbox.body.data.some((m) => m.content === 'hi boss'));
  });

  it('lists who you can message: a tasker sees their admin', async () => {
    const res = await as.taskerA.get('/api/messages/contacts');
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.data.map((u) => u.id), [f.adminA.id]);
  });

  it("blocks messaging people outside your team", async () => {
    denied(await as.taskerA.post('/api/messages/send').send({ toId: f.taskerB.id, content: 'hey' }));
    denied(await as.adminA.post('/api/messages/send').send({ toId: f.taskerB.id, content: 'hey' }));
  });

  it('lets you reply to someone who messaged you', async () => {
    const first = await as.superAdmin.post('/api/messages/send').send({ toId: f.taskerA.id, content: 'checking in' });
    assert.equal(first.status, 201);
    const reply = await as.taskerA.post('/api/messages/send').send({ toId: f.superAdmin.id, content: 'all good' });
    assert.equal(reply.status, 201);
  });

  it("blocks marking someone else's message or notification as read", async () => {
    denied(await as.taskerA.patch(`/api/messages/${f.messageB.id}/read`));
    denied(await as.taskerA.patch(`/api/notifications/${f.notificationB.id}/read`));
    const [m, n] = await Promise.all([
      prisma.message.findUnique({ where: { id: f.messageB.id } }),
      prisma.notification.findUnique({ where: { id: f.notificationB.id } }),
    ]);
    assert.equal(m.isRead, false);
    assert.equal(n.isRead, false);
  });
});
