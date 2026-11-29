/* =========================================================
 * Authentication Middleware (Separate User & Admin Secrets)
 * ========================================================= */

const jwt = require('jsonwebtoken');
const { getDb } = require('../db/database');

const USER_JWT_SECRET = process.env.JWT_SECRET || 'renthouse-user-marketplace-secret-2026';
const ADMIN_JWT_SECRET = process.env.ADMIN_JWT_SECRET || 'renthouse-admin-control-secret-2026';

function signToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role, name: user.name },
    USER_JWT_SECRET,
    { expiresIn: '7d' }
  );
}

function signAdminToken(admin) {
  return jwt.sign(
    { id: admin.id, email: admin.email, role: 'admin', name: admin.name },
    ADMIN_JWT_SECRET,
    { expiresIn: '1d' }
  );
}

function fetchUserById(id) {
  const db = getDb();
  const stmt = db.prepare(
    'SELECT id, name, email, phone, role, avatar, district, bio, is_active, created_at FROM users WHERE id = ?'
  );
  stmt.bind([id]);
  let user = null;
  if (stmt.step()) {
    user = stmt.getAsObject();
  }
  stmt.free();
  return user;
}

function extractToken(req) {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
}

function authenticate(req, res, next) {
  const token = extractToken(req);
  if (!token) {
    return res.status(401).json({ success: false, error: 'Please sign in to perform this action.' });
  }
  try {
    const decoded = jwt.verify(token, USER_JWT_SECRET);
    const user = fetchUserById(decoded.id);
    if (!user || !user.is_active || user.role === 'admin') {
      return res.status(401).json({ success: false, error: 'Account not found or inactive.' });
    }
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ success: false, error: 'Invalid or expired session. Please sign in again.' });
  }
}

function optionalAuth(req, res, next) {
  const token = extractToken(req);
  if (!token) {
    req.user = null;
    return next();
  }
  try {
    const decoded = jwt.verify(token, USER_JWT_SECRET);
    const user = fetchUserById(decoded.id);
    req.user = user && user.is_active && user.role !== 'admin' ? user : null;
  } catch {
    req.user = null;
  }
  next();
}

function authenticateAdmin(req, res, next) {
  const token = extractToken(req);
  if (!token) {
    return res.status(401).json({ success: false, error: 'Admin authentication required.' });
  }
  try {
    const decoded = jwt.verify(token, ADMIN_JWT_SECRET);
    const user = fetchUserById(decoded.id);
    if (!user || !user.is_active || user.role !== 'admin') {
      return res.status(403).json({ success: false, error: 'Administrator privileges required.' });
    }
    req.admin = user;
    next();
  } catch {
    return res.status(401).json({ success: false, error: 'Invalid or expired admin session.' });
  }
}

module.exports = {
  signToken,
  signAdminToken,
  authenticate,
  optionalAuth,
  authenticateAdmin,
};
