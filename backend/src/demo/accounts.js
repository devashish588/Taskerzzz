// The public demo logins. Their passwords are shown on the login page on purpose,
// so when DEMO_MODE=true nobody can lock them, change their passwords or roles.
const SUPER_ADMIN = { name: 'Super Admin', email: 'superadmin@taskerzz.com', password: 'SuperAdmin@123', role: 'SUPER_ADMIN' };

const ADMINS = [
  { name: 'Rahul Sharma', email: 'admin@taskerzz.com', password: 'admin123', role: 'ADMIN' },
  { name: 'Priya Patel', email: 'priya.admin@taskerzz.com', password: 'admin123', role: 'ADMIN' },
];

// Five taskers per admin, in the same order as ADMINS.
const TASKERS = [
  ['Alice Johnson', 'alice'], ['Bob Smith', 'bob'], ['Charlie Davis', 'charlie'], ['Diana Wilson', 'diana'], ['Ethan Brown', 'ethan'],
  ['Fiona Chen', 'fiona'], ['George Kumar', 'george'], ['Hannah Lee', 'hannah'], ['Ivan Morales', 'ivan'], ['Julia Roberts', 'julia'],
].map(([name, handle]) => ({ name, email: `${handle}@taskerzz.com`, password: 'tasker123', role: 'TASKER' }));

const DEMO_EMAILS = new Set([SUPER_ADMIN, ...ADMINS, ...TASKERS].map((a) => a.email));

const isDemoMode = () => process.env.DEMO_MODE === 'true';

const isProtectedDemoAccount = (email) => isDemoMode() && DEMO_EMAILS.has(String(email).toLowerCase());

module.exports = { SUPER_ADMIN, ADMINS, TASKERS, DEMO_EMAILS, isDemoMode, isProtectedDemoAccount };
