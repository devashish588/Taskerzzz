const { verifyAccessToken } = require('../utils/jwt');
const prisma = require('../utils/prisma');

const authenticate = async (req, res, next) => {
  try {
    const token = req.cookies?.accessToken || 
                  req.headers.authorization?.replace('Bearer ', '');

    if (!token) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const decoded = verifyAccessToken(token);
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: { id: true, name: true, email: true, role: true, isActive: true, avatar: true, managerId: true },
    });

    if (!user || !user.isActive) {
      return res.status(401).json({ error: 'User not found or deactivated' });
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired', code: 'TOKEN_EXPIRED' });
    }
    return res.status(401).json({ error: 'Invalid token' });
  }
};

// Only SUPER_ADMIN can access
const superAdminOnly = (req, res, next) => {
  if (req.user?.role !== 'SUPER_ADMIN') {
    return res.status(403).json({ error: 'Super Admin access only' });
  }
  next();
};

// SUPER_ADMIN or ADMIN can access
const adminOrAbove = (req, res, next) => {
  if (!['SUPER_ADMIN', 'ADMIN'].includes(req.user?.role)) {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
};

// Any authenticated user
const anyRole = (req, res, next) => {
  next();
};

// Scope guard — ensures ADMIN queries only return their own taskers' data
const scopeGuard = async (req, res, next) => {
  if (req.user.role === 'ADMIN') {
    // Get list of tasker IDs managed by this admin
    const taskers = await prisma.user.findMany({
      where: { managerId: req.user.id, isActive: true },
      select: { id: true },
    });
    req.scopeFilter = { managerId: req.user.id };
    req.taskerIds = taskers.map(t => t.id);
  } else if (req.user.role === 'TASKER') {
    req.scopeFilter = { id: req.user.id };
    req.taskerIds = [req.user.id];
  }
  // SUPER_ADMIN has no scope filter — sees everything
  next();
};

module.exports = { authenticate, superAdminOnly, adminOrAbove, anyRole, scopeGuard };
