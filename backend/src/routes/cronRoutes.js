// Called once a day by Vercel Cron (see vercel.json). Vercel sends
// `Authorization: Bearer $CRON_SECRET`; anything else is rejected.
const express = require('express');
const prisma = require('../utils/prisma');
const { isDemoMode } = require('../demo/accounts');
const { resetDemoData } = require('../demo/seed');

const router = express.Router();

router.get('/reset-demo', async (req, res, next) => {
  if (!isDemoMode()) return res.status(404).json({ error: 'Not found' });
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.authorization !== `Bearer ${secret}`) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  try {
    const summary = await resetDemoData(prisma);
    res.json({ ok: true, resetAt: new Date().toISOString(), ...summary });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
