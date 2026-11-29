/* =========================================================
 * Dedicated Admin Panel API Routes (Served on Separate Port 4000)
 * ========================================================= */

const express = require('express');
const bcrypt = require('bcryptjs');
const router = express.Router();
const { getDb, saveDb } = require('../db/database');
const { signAdminToken, authenticateAdmin } = require('../middleware/auth');

function queryAll(sql, params = []) {
  const db = getDb();
  const stmt = db.prepare(sql);
  if (params.length) stmt.bind(params);
  const rows = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  stmt.free();
  return rows;
}

function queryOne(sql, params = []) {
  const rows = queryAll(sql, params);
  return rows[0] || null;
}

function sanitize(str) {
  if (typeof str !== 'string') return '';
  return str.trim().replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// ── Separate Admin Login ─────────────────────────────────────
router.post('/login', (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'Admin email and password are required.' });
    }

    const adminRow = queryOne("SELECT * FROM users WHERE LOWER(email) = ? AND role = 'admin'", [
      email.trim().toLowerCase(),
    ]);
    if (!adminRow || !bcrypt.compareSync(password, adminRow.password_hash)) {
      return res.status(401).json({ success: false, error: 'Invalid administrator credentials.' });
    }
    if (!adminRow.is_active) {
      return res.status(403).json({ success: false, error: 'Admin account is suspended.' });
    }

    const { password_hash, ...admin } = adminRow;
    const token = signAdminToken(admin);
    res.json({ success: true, token, admin });
  } catch (err) {
    console.error('Admin login error:', err);
    res.status(500).json({ success: false, error: 'Admin login failed.' });
  }
});

router.get('/me', authenticateAdmin, (req, res) => {
  res.json({ success: true, admin: req.admin });
});

router.get('/overview', authenticateAdmin, (req, res) => {
  try {
    const stats = {
      totalHouses: queryOne('SELECT COUNT(*) AS c FROM houses')?.c || 0,
      approvedHouses: queryOne("SELECT COUNT(*) AS c FROM houses WHERE status = 'approved'")?.c || 0,
      pendingHouses: queryOne("SELECT COUNT(*) AS c FROM houses WHERE status = 'pending'")?.c || 0,
      rentedOrSold: queryOne("SELECT COUNT(*) AS c FROM houses WHERE status IN ('rented', 'sold')")?.c || 0,
      totalUsers: queryOne("SELECT COUNT(*) AS c FROM users WHERE role != 'admin'")?.c || 0,
      totalBookings: queryOne('SELECT COUNT(*) AS c FROM bookings')?.c || 0,
      totalMessages: queryOne('SELECT COUNT(*) AS c FROM messages')?.c || 0,
      totalViews: queryOne('SELECT COALESCE(SUM(views), 0) AS c FROM houses')?.c || 0,
    };
    res.json({ success: true, data: stats });
  } catch (err) {
    console.error('Admin overview error:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch overview.' });
  }
});

router.get('/houses', authenticateAdmin, (req, res) => {
  try {
    const houses = queryAll(`
      SELECT h.*, u.name AS owner_name, u.email AS owner_email,
             (SELECT image_url FROM house_images WHERE house_id = h.id ORDER BY is_primary DESC, sort_order ASC, id ASC LIMIT 1) AS thumbnail
      FROM houses h
      LEFT JOIN users u ON h.owner_id = u.id
      ORDER BY h.id DESC
    `);
    res.json({ success: true, data: houses });
  } catch (err) {
    console.error('Admin houses error:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch listings.' });
  }
});

router.patch('/houses/:id', authenticateAdmin, (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { status, is_featured } = req.body;
    const db = getDb();

    if (status) {
      const valid = ['approved', 'pending', 'rejected', 'rented', 'sold', 'draft'];
      if (!valid.includes(status)) return res.status(400).json({ success: false, error: 'Invalid status.' });
      db.run('UPDATE houses SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [status, id]);
    }
    if (is_featured !== undefined) {
      db.run('UPDATE houses SET is_featured = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [
        is_featured ? 1 : 0,
        id,
      ]);
    }
    saveDb();
    res.json({ success: true });
  } catch (err) {
    console.error('Admin update house error:', err);
    res.status(500).json({ success: false, error: 'Failed to update listing.' });
  }
});

router.delete('/houses/:id', authenticateAdmin, (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const db = getDb();
    db.run('DELETE FROM house_images WHERE house_id = ?', [id]);
    db.run('DELETE FROM favorites WHERE house_id = ?', [id]);
    db.run('UPDATE bookings SET house_id = NULL WHERE house_id = ?', [id]);
    db.run('UPDATE messages SET house_id = NULL WHERE house_id = ?', [id]);
    db.run('DELETE FROM houses WHERE id = ?', [id]);
    saveDb();
    res.json({ success: true });
  } catch (err) {
    console.error('Admin delete house error:', err);
    res.status(500).json({ success: false, error: 'Failed to delete listing.' });
  }
});

router.get('/users', authenticateAdmin, (req, res) => {
  try {
    const users = queryAll(`
      SELECT u.id, u.name, u.email, u.phone, u.role, u.district, u.is_active, u.created_at,
             (SELECT COUNT(*) FROM houses WHERE owner_id = u.id) AS listings_count
      FROM users u
      WHERE u.role != 'admin'
      ORDER BY u.id DESC
    `);
    res.json({ success: true, data: users });
  } catch (err) {
    console.error('Admin users error:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch users.' });
  }
});

router.patch('/users/:id', authenticateAdmin, (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { is_active } = req.body;
    const db = getDb();
    if (is_active !== undefined) {
      db.run("UPDATE users SET is_active = ? WHERE id = ? AND role != 'admin'", [is_active ? 1 : 0, id]);
    }
    saveDb();
    res.json({ success: true });
  } catch (err) {
    console.error('Admin user update error:', err);
    res.status(500).json({ success: false, error: 'Failed to update user.' });
  }
});

router.get('/bookings', authenticateAdmin, (req, res) => {
  try {
    const bookings = queryAll(`
      SELECT b.*, h.title AS house_title
      FROM bookings b
      LEFT JOIN houses h ON b.house_id = h.id
      ORDER BY b.created_at DESC
    `);
    res.json({ success: true, data: bookings });
  } catch (err) {
    console.error('Admin bookings error:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch bookings.' });
  }
});

router.patch('/bookings/:id', authenticateAdmin, (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { status } = req.body;
    const valid = ['pending', 'confirmed', 'completed', 'cancelled'];
    if (!valid.includes(status)) return res.status(400).json({ success: false, error: 'Invalid status.' });

    const db = getDb();
    db.run('UPDATE bookings SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [status, id]);
    saveDb();
    res.json({ success: true });
  } catch (err) {
    console.error('Admin booking update error:', err);
    res.status(500).json({ success: false, error: 'Failed to update booking.' });
  }
});

router.get('/messages', authenticateAdmin, (req, res) => {
  try {
    const messages = queryAll(`
      SELECT m.*, h.title AS house_title
      FROM messages m
      LEFT JOIN houses h ON m.house_id = h.id
      ORDER BY m.created_at DESC
    `);
    res.json({ success: true, data: messages });
  } catch (err) {
    console.error('Admin messages error:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch messages.' });
  }
});

router.patch('/messages/:id', authenticateAdmin, (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { is_read, reply } = req.body;
    const db = getDb();
    db.run(
      `UPDATE messages SET
        is_read = COALESCE(?, is_read),
        reply = COALESCE(?, reply),
        replied_at = CASE WHEN ? IS NOT NULL THEN CURRENT_TIMESTAMP ELSE replied_at END
       WHERE id = ?`,
      [is_read !== undefined ? (is_read ? 1 : 0) : null, reply ? sanitize(reply) : null, reply || null, id]
    );
    saveDb();
    res.json({ success: true });
  } catch (err) {
    console.error('Admin message update error:', err);
    res.status(500).json({ success: false, error: 'Failed to update message.' });
  }
});

module.exports = router;
