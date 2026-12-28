// npm run seed           -> fills an empty database with the demo workspace
// npm run seed -- --reset -> wipes all data first (asks you to type the host name)
require('dotenv').config();
const readline = require('node:readline/promises');
const { PrismaClient } = require('@prisma/client');
const { seedDemoData, resetDemoData } = require('../src/demo/seed');

const prisma = new PrismaClient();
const log = (msg) => console.log(`  ✓ ${msg}`);

async function confirmReset() {
  const host = new URL(process.env.DATABASE_URL).hostname;
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const answer = await rl.question(`This deletes ALL data on ${host}. Type the host name to continue: `);
  rl.close();
  return answer.trim() === host;
}

async function main() {
  if (process.argv.includes('--reset')) {
    if (!(await confirmReset())) return console.log('Cancelled.');
    console.log('Resetting the demo workspace...');
    await resetDemoData(prisma, log);
  } else {
    const users = await prisma.user.count();
    if (users > 0) {
      console.log(`Database already has ${users} users; nothing to do. Use \`npm run seed -- --reset\` to start over.`);
      return;
    }
    console.log('Seeding the demo workspace...');
    await seedDemoData(prisma, log);
  }
  console.log('Done. Sign in with any account listed in backend/src/demo/accounts.js.');
}

main()
  .catch((e) => { console.error('Seed failed:', e); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
