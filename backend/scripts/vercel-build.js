// Build step for the backend service on Vercel (see vercel.json).
// Production deploys apply pending migrations; previews skip them because
// they share the production database.
const { execSync } = require('node:child_process');

const run = (cmd) => execSync(cmd, { stdio: 'inherit' });

run('npx prisma generate');
if (process.env.VERCEL_ENV === 'production') {
  run('npx prisma migrate deploy');
} else {
  console.log(`Skipping migrations for VERCEL_ENV=${process.env.VERCEL_ENV || 'local'}.`);
}
