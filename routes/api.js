/* =========================================================
 * Negombo House Rentals / Rent House – Marketplace API Routes
 * Compatible with sql.js & existing endpoints while adding
 * auth, owner dashboard, multi-image uploads, search,
 * favorites, and admin moderation.
 * ========================================================= */

const express = require('express');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const router = express.Router();
const { getDb, saveDb } = require('../db/database');
const { signToken, authenticate, optionalAuth, requireRole } = require('../middleware/auth');

// ── File Upload Configuration (Multer) ───────────────────────
const uploadDir = path.join(__dirname, '..', 'public', 'uploads', 'properties');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || '.jpg').toLowerCase();
    const safeExt = ['.jpg', '.jpeg', '.png', '.webp'].includes(ext) ? ext : '.jpg';
    cb(null, `prop-${Date.now()}-${Math.round(Math.random() * 1e6)}${safeExt}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 10 },
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error('Only JPG, PNG, and WebP images are allowed.'));
  },
});

// ── Validation & Query Helpers ───────────────────────────────
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidPhone(phone) {
  return /^[\d\s+\-()]{7,20}$/.test(phone);
}

function sanitize(str) {
  if (typeof str !== 'string') return '';
  return str.trim().replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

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

function parseFacilities(jsonStr) {
  if (!jsonStr) return [];
  try {
    const parsed = JSON.parse(jsonStr);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function formatHouseRow(row, favSet = new Set()) {
  if (!row) return null;
  return {
    ...row,
    facilities: parseFacilities(row.facilities_json),
    is_favorited: favSet.has(row.id),
  };
}

function getUserFavSet(userId) {
  if (!userId) return new Set();
  const rows = queryAll('SELECT house_id FROM favorites WHERE user_id = ?', [userId]);
  return new Set(rows.map(r => r.house_id));
}

// ═════════════════════════════════════════════════════════════
// AUTHENTICATION ROUTES
// ═════════════════════════════════════════════════════════════

router.post('/auth/register', (req, res) => {
  try {
    const { name, email, phone, password, role, district } = req.body;
    const errors = [];
    if (!name || name.trim().length < 2) errors.push('Name must be at least 2 characters.');
    if (!email || !isValidEmail(email)) errors.push('Valid email address is required.');
    if (!password || password.length < 6) errors.push('Password must be at least 6 characters.');

    const cleanRole = role === 'owner' ? 'owner' : 'buyer';
    if (errors.length > 0) {
      return res.status(400).json({ success: false, error: errors[0], errors });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = queryOne('SELECT id FROM users WHERE LOWER(email) = ?', [normalizedEmail]);
    if (existing) {
      return res.status(409).json({ success: false, error: 'An account with this email already exists.' });
    }

    const hash = bcrypt.hashSync(password, 10);
    const db = getDb();
    db.run(
      `INSERT INTO users (name, email, phone, password_hash, role, district)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [sanitize(name), normalizedEmail, sanitize(phone || ''), hash, cleanRole, sanitize(district || 'Gampaha')]
    );
    saveDb();

    const user = queryOne(
      'SELECT id, name, email, phone, role, avatar, district, bio, is_active, created_at FROM users WHERE LOWER(email) = ?',
      [normalizedEmail]
    );
    const token = signToken(user);

    res.status(201).json({ success: true, token, user });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ success: false, error: 'Registration failed.' });
  }
});

router.post('/auth/login', (req, res) => {
  try {
    const { email, password } = req.body;
    if (!password) {
      return res.status(400).json({ success: false, error: 'Password is required.' });
    }

    // Support legacy password-only admin login or email+password login
    let lookupEmail = (email || '').trim().toLowerCase();
    if (!lookupEmail || lookupEmail === 'admin') {
      lookupEmail = 'admin@negomborentals.lk';
    }

    const userRow = queryOne('SELECT * FROM users WHERE LOWER(email) = ?', [lookupEmail]);
    if (!userRow || !bcrypt.compareSync(password, userRow.password_hash)) {
      return res.status(401).json({ success: false, error: 'Invalid email or password.' });
    }

    if (!userRow.is_active) {
      return res.status(403).json({ success: false, error: 'Your account has been suspended.' });
    }

    const { password_hash, ...user } = userRow;
    const token = signToken(user);

    res.json({ success: true, token, user });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ success: false, error: 'Login failed.' });
  }
});

router.get('/auth/me', authenticate, (req, res) => {
  res.json({ success: true, user: req.user });
});

router.put('/auth/profile', authenticate, (req, res) => {
  try {
    const { name, phone, district, bio, current_password, new_password } = req.body;
    const db = getDb();

    if (name && name.trim().length < 2) {
      return res.status(400).json({ success: false, error: 'Name must be at least 2 characters.' });
    }

    if (new_password) {
      if (new_password.length < 6) {
        return res.status(400).json({ success: false, error: 'New password must be at least 6 characters.' });
      }
      const fullUser = queryOne('SELECT password_hash FROM users WHERE id = ?', [req.user.id]);
      if (!current_password || !bcrypt.compareSync(current_password, fullUser.password_hash)) {
        return res.status(400).json({ success: false, error: 'Current password is incorrect.' });
      }
      const newHash = bcrypt.hashSync(new_password, 10);
      db.run('UPDATE users SET password_hash = ? WHERE id = ?', [newHash, req.user.id]);
    }

    db.run(
      'UPDATE users SET name = ?, phone = ?, district = ?, bio = ? WHERE id = ?',
      [
        sanitize(name || req.user.name),
        sanitize(phone !== undefined ? phone : req.user.phone || ''),
        sanitize(district !== undefined ? district : req.user.district || 'Gampaha'),
        sanitize(bio !== undefined ? bio : req.user.bio || ''),
        req.user.id,
      ]
    );
    saveDb();

    const updated = queryOne(
      'SELECT id, name, email, phone, role, avatar, district, bio, is_active, created_at FROM users WHERE id = ?',
      [req.user.id]
    );
    res.json({ success: true, user: updated });
  } catch (err) {
    console.error('Profile update error:', err);
    res.status(500).json({ success: false, error: 'Failed to update profile.' });
  }
});

// ═════════════════════════════════════════════════════════════
// PUBLIC MARKETPLACE PROPERTY ROUTES
// ═════════════════════════════════════════════════════════════

router.get('/houses/locations', (req, res) => {
  try {
    const locations = queryAll(`
      SELECT district, city, COUNT(*) AS count
      FROM houses
      WHERE status IN ('approved', 'rented', 'sold')
      GROUP BY district, city
      ORDER BY count DESC, city ASC
    `);
    res.json({ success: true, data: locations });
  } catch (err) {
    console.error('Locations error:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch locations.' });
  }
});

router.get('/houses', optionalAuth, (req, res) => {
  try {
    const {
      q,
      listing_type,
      property_type,
      category,
      district,
      city,
      min_price,
      max_price,
      bedrooms,
      bathrooms,
      furnishing,
      parking,
      featured,
      status,
      sort = 'newest',
      page = '1',
      limit = '24',
    } = req.query;

    const where = [];
    const params = [];

    if (status && status !== 'all') {
      where.push('h.status = ?');
      params.push(status);
    } else if (!status) {
      where.push("h.status IN ('approved', 'rented', 'sold')");
    }

    if (q && q.trim()) {
      const term = `%${q.trim().toLowerCase()}%`;
      where.push(
        '(LOWER(h.title) LIKE ? OR LOWER(h.description) LIKE ? OR LOWER(h.location) LIKE ? OR LOWER(h.city) LIKE ? OR LOWER(h.district) LIKE ? OR LOWER(h.area) LIKE ?)'
      );
      params.push(term, term, term, term, term, term);
    }

    if (listing_type && listing_type !== 'all') {
      where.push('LOWER(h.listing_type) = ?');
      params.push(listing_type.toLowerCase());
    }

    if (property_type && property_type !== 'all') {
      where.push('LOWER(h.property_type) = ?');
      params.push(property_type.toLowerCase());
    }

    if (category && category !== 'all') {
      where.push('LOWER(h.category) = ?');
      params.push(category.toLowerCase());
    }

    if (district && district !== 'all') {
      where.push('LOWER(h.district) = ?');
      params.push(district.toLowerCase());
    }

    if (city && city !== 'all') {
      where.push('LOWER(h.city) = ?');
      params.push(city.toLowerCase());
    }

    if (min_price !== undefined && min_price !== '') {
      const val = Number(min_price);
      if (!isNaN(val)) {
        where.push('h.price >= ?');
        params.push(val);
      }
    }

    if (max_price !== undefined && max_price !== '') {
      const val = Number(max_price);
      if (!isNaN(val)) {
        where.push('h.price <= ?');
        params.push(val);
      }
    }

    if (bedrooms && bedrooms !== 'all') {
      const beds = parseInt(bedrooms, 10);
      if (!isNaN(beds)) {
        where.push('h.bedrooms >= ?');
        params.push(beds);
      }
    }

    if (bathrooms && bathrooms !== 'all') {
      const baths = parseInt(bathrooms, 10);
      if (!isNaN(baths)) {
        where.push('h.bathrooms >= ?');
        params.push(baths);
      }
    }

    if (furnishing && furnishing !== 'all') {
      where.push('LOWER(h.furnishing) = ?');
      params.push(furnishing.toLowerCase());
    }

    if (parking === '1' || parking === 'true') {
      where.push('h.has_parking = 1');
    }

    if (featured === '1' || featured === 'true') {
      where.push('h.is_featured = 1');
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

    let orderBy = 'h.is_featured DESC, h.id DESC';
    if (sort === 'price_asc') orderBy = 'h.price ASC';
    else if (sort === 'price_desc') orderBy = 'h.price DESC';
    else if (sort === 'popular') orderBy = 'h.views DESC, h.id DESC';
    else if (sort === 'oldest') orderBy = 'h.id ASC';

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 24));
    const offset = (pageNum - 1) * limitNum;

    const totalRow = queryOne(`SELECT COUNT(*) AS total FROM houses h ${whereSql}`, params);
    const total = totalRow?.total || 0;

    const houses = queryAll(
      `SELECT h.*,
              u.name AS owner_name,
              u.phone AS owner_phone,
              (SELECT image_url FROM house_images WHERE house_id = h.id ORDER BY is_primary DESC, sort_order ASC, id ASC LIMIT 1) AS thumbnail
       FROM houses h
       LEFT JOIN users u ON h.owner_id = u.id
       ${whereSql}
       ORDER BY ${orderBy}
       LIMIT ? OFFSET ?`,
      [...params, limitNum, offset]
    );

    const favSet = getUserFavSet(req.user?.id);
    const formatted = houses.map(h => formatHouseRow(h, favSet));

    res.json({
      success: true,
      data: formatted,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.max(1, Math.ceil(total / limitNum)),
      },
    });
  } catch (err) {
    console.error('Error fetching houses:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch houses.' });
  }
});

router.get('/houses/:id', optionalAuth, (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) return res.status(400).json({ success: false, error: 'Invalid house ID.' });

    const house = queryOne(
      `SELECT h.*, u.name AS owner_name, u.phone AS owner_phone, u.email AS owner_email, u.district AS owner_district, u.bio AS owner_bio
       FROM houses h
       LEFT JOIN users u ON h.owner_id = u.id
       WHERE h.id = ?`,
      [id]
    );
    if (!house) return res.status(404).json({ success: false, error: 'House not found.' });

    // Increment view counter unless skipped
    if (req.query.skipView !== '1') {
      const db = getDb();
      db.run('UPDATE houses SET views = COALESCE(views, 0) + 1 WHERE id = ?', [id]);
      saveDb();
      house.views = (house.views || 0) + 1;
    }

    const images = queryAll(
      'SELECT * FROM house_images WHERE house_id = ? ORDER BY is_primary DESC, sort_order ASC, id ASC',
      [id]
    );
    const favSet = getUserFavSet(req.user?.id);

    res.json({
      success: true,
      data: {
        ...formatHouseRow(house, favSet),
        images,
      },
    });
  } catch (err) {
    console.error('Error fetching house:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch house details.' });
  }
});

// ═════════════════════════════════════════════════════════════
// FAVORITES ROUTES
// ═════════════════════════════════════════════════════════════

router.get('/favorites', authenticate, (req, res) => {
  try {
    const rows = queryAll(
      `SELECT h.*,
              (SELECT image_url FROM house_images WHERE house_id = h.id ORDER BY is_primary DESC, sort_order ASC, id ASC LIMIT 1) AS thumbnail
       FROM favorites f
       JOIN houses h ON f.house_id = h.id
       WHERE f.user_id = ?
       ORDER BY f.created_at DESC`,
      [req.user.id]
    );
    const favSet = new Set(rows.map(r => r.id));
    res.json({ success: true, data: rows.map(r => formatHouseRow(r, favSet)) });
  } catch (err) {
    console.error('Favorites error:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch favorites.' });
  }
});

router.post('/favorites/:houseId', authenticate, (req, res) => {
  try {
    const houseId = parseInt(req.params.houseId, 10);
    if (isNaN(houseId)) return res.status(400).json({ success: false, error: 'Invalid property ID.' });

    const existsHouse = queryOne('SELECT id FROM houses WHERE id = ?', [houseId]);
    if (!existsHouse) return res.status(404).json({ success: false, error: 'Property not found.' });

    const db = getDb();
    const existingFav = queryOne('SELECT id FROM favorites WHERE user_id = ? AND house_id = ?', [
      req.user.id,
      houseId,
    ]);

    let favorited = false;
    if (existingFav) {
      db.run('DELETE FROM favorites WHERE id = ?', [existingFav.id]);
      favorited = false;
    } else {
      db.run('INSERT INTO favorites (user_id, house_id) VALUES (?, ?)', [req.user.id, houseId]);
      favorited = true;
    }
    saveDb();

    res.json({ success: true, favorited });
  } catch (err) {
    console.error('Toggle favorite error:', err);
    res.status(500).json({ success: false, error: 'Failed to update favorite.' });
  }
});

// ═════════════════════════════════════════════════════════════
// IMAGE UPLOAD & OWNER PROPERTY MANAGEMENT
// ═════════════════════════════════════════════════════════════

router.post('/upload', authenticate, requireRole('owner', 'admin'), upload.array('images', 10), (req, res) => {
  try {
    const files = (req.files || []).map(f => ({
      url: `/uploads/properties/${f.filename}`,
      filename: f.filename,
      originalName: f.originalname,
    }));
    res.status(201).json({ success: true, files });
  } catch (err) {
    console.error('Upload error:', err);
    res.status(400).json({ success: false, error: err.message || 'Failed to upload images.' });
  }
});

router.get('/owner/houses', authenticate, requireRole('owner', 'admin'), (req, res) => {
  try {
    const houses = queryAll(
      `SELECT h.*,
              (SELECT image_url FROM house_images WHERE house_id = h.id ORDER BY is_primary DESC, sort_order ASC, id ASC LIMIT 1) AS thumbnail,
              (SELECT COUNT(*) FROM bookings WHERE house_id = h.id) AS bookings_count,
              (SELECT COUNT(*) FROM messages WHERE house_id = h.id) AS messages_count
       FROM houses h
       WHERE h.owner_id = ?
       ORDER BY h.id DESC`,
      [req.user.id]
    );
    res.json({ success: true, data: houses.map(h => formatHouseRow(h)) });
  } catch (err) {
    console.error('Owner houses error:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch your properties.' });
  }
});

router.post('/owner/houses', authenticate, requireRole('owner', 'admin'), (req, res) => {
  try {
    const b = req.body;
    if (!b.title || b.title.trim().length < 3) {
      return res.status(400).json({ success: false, error: 'Property title is required (min 3 characters).' });
    }
    const price = Number(b.price);
    if (isNaN(price) || price <= 0) {
      return res.status(400).json({ success: false, error: 'Valid property price is required.' });
    }

    const db = getDb();
    const district = sanitize(b.district || 'Gampaha');
    const city = sanitize(b.city || 'Negombo');
    const area = sanitize(b.area || '');
    const composedLocation =
      sanitize(b.location || '') || [area, city, district, 'Sri Lanka'].filter(Boolean).join(', ');
    const facilitiesJson = JSON.stringify(Array.isArray(b.facilities) ? b.facilities : []);
    const status = b.status === 'draft' ? 'draft' : 'approved';

    db.run(
      `INSERT INTO houses (
        owner_id, title, description, category, listing_type, property_type,
        bedrooms, bathrooms, floors, house_size, land_size, furnishing,
        has_kitchen, has_parking, has_water, has_electricity,
        district, city, area, address, location, google_link,
        latitude, longitude, price, currency, advance_payment, price_negotiable,
        facilities_json, status, is_featured
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.id,
        sanitize(b.title),
        sanitize(b.description || ''),
        sanitize(b.category || 'Residential'),
        b.listing_type === 'sale' ? 'sale' : 'rent',
        sanitize(b.property_type || 'House'),
        parseInt(b.bedrooms, 10) || 1,
        parseInt(b.bathrooms, 10) || 1,
        parseInt(b.floors, 10) || 1,
        parseInt(b.house_size, 10) || 1200,
        parseFloat(b.land_size) || 0,
        sanitize(b.furnishing || 'Furnished'),
        b.has_kitchen !== undefined ? (b.has_kitchen ? 1 : 0) : 1,
        b.has_parking !== undefined ? (b.has_parking ? 1 : 0) : 1,
        b.has_water !== undefined ? (b.has_water ? 1 : 0) : 1,
        b.has_electricity !== undefined ? (b.has_electricity ? 1 : 0) : 1,
        district,
        city,
        area,
        sanitize(b.address || ''),
        composedLocation,
        sanitize(b.google_link || ''),
        b.latitude ? parseFloat(b.latitude) : null,
        b.longitude ? parseFloat(b.longitude) : null,
        price,
        b.currency === 'LKR' ? 'LKR' : 'USD',
        parseFloat(b.advance_payment) || 0,
        b.price_negotiable ? 1 : 0,
        facilitiesJson,
        status,
        req.user.role === 'admin' && b.is_featured ? 1 : 0,
      ]
    );

    const idRow = queryOne('SELECT last_insert_rowid() AS id');
    const houseId = idRow.id;

    const images = Array.isArray(b.images) ? b.images : [];
    images.forEach((img, idx) => {
      const url = typeof img === 'string' ? img : img.image_url || img.url;
      if (!url) return;
      db.run(
        'INSERT INTO house_images (house_id, image_url, alt_text, sort_order, is_primary) VALUES (?, ?, ?, ?, ?)',
        [houseId, url, sanitize(img.alt_text || `${b.title} – View ${idx + 1}`), idx, idx === 0 ? 1 : 0]
      );
    });

    saveDb();
    const created = queryOne('SELECT * FROM houses WHERE id = ?', [houseId]);
    res.status(201).json({ success: true, data: formatHouseRow(created) });
  } catch (err) {
    console.error('Create property error:', err);
    res.status(500).json({ success: false, error: 'Failed to publish property.' });
  }
});

router.put('/owner/houses/:id', authenticate, requireRole('owner', 'admin'), (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) return res.status(400).json({ success: false, error: 'Invalid property ID.' });

    const existing = queryOne('SELECT * FROM houses WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ success: false, error: 'Property not found.' });

    if (req.user.role !== 'admin' && existing.owner_id !== req.user.id) {
      return res.status(403).json({ success: false, error: 'You can only edit your own properties.' });
    }

    const b = req.body;
    const db = getDb();

    const district = sanitize(b.district !== undefined ? b.district : existing.district);
    const city = sanitize(b.city !== undefined ? b.city : existing.city);
    const area = sanitize(b.area !== undefined ? b.area : existing.area);
    const location =
      b.location !== undefined
        ? sanitize(b.location)
        : [area, city, district, 'Sri Lanka'].filter(Boolean).join(', ');

    const allowedOwnerStatuses = ['approved', 'draft', 'rented', 'sold'];
    let nextStatus = existing.status;
    if (b.status) {
      if (req.user.role === 'admin' || allowedOwnerStatuses.includes(b.status)) {
        nextStatus = b.status;
      }
    }

    db.run(
      `UPDATE houses SET
        title = ?, description = ?, category = ?, listing_type = ?, property_type = ?,
        bedrooms = ?, bathrooms = ?, floors = ?, house_size = ?, land_size = ?, furnishing = ?,
        has_kitchen = ?, has_parking = ?, has_water = ?, has_electricity = ?,
        district = ?, city = ?, area = ?, address = ?, location = ?, google_link = ?,
        latitude = ?, longitude = ?, price = ?, currency = ?, advance_payment = ?,
        price_negotiable = ?, facilities_json = ?, status = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [
        b.title !== undefined ? sanitize(b.title) : existing.title,
        b.description !== undefined ? sanitize(b.description) : existing.description,
        b.category !== undefined ? sanitize(b.category) : existing.category,
        b.listing_type !== undefined ? (b.listing_type === 'sale' ? 'sale' : 'rent') : existing.listing_type,
        b.property_type !== undefined ? sanitize(b.property_type) : existing.property_type,
        b.bedrooms !== undefined ? parseInt(b.bedrooms, 10) || 1 : existing.bedrooms,
        b.bathrooms !== undefined ? parseInt(b.bathrooms, 10) || 1 : existing.bathrooms,
        b.floors !== undefined ? parseInt(b.floors, 10) || 1 : existing.floors,
        b.house_size !== undefined ? parseInt(b.house_size, 10) || 0 : existing.house_size,
        b.land_size !== undefined ? parseFloat(b.land_size) || 0 : existing.land_size,
        b.furnishing !== undefined ? sanitize(b.furnishing) : existing.furnishing,
        b.has_kitchen !== undefined ? (b.has_kitchen ? 1 : 0) : existing.has_kitchen,
        b.has_parking !== undefined ? (b.has_parking ? 1 : 0) : existing.has_parking,
        b.has_water !== undefined ? (b.has_water ? 1 : 0) : existing.has_water,
        b.has_electricity !== undefined ? (b.has_electricity ? 1 : 0) : existing.has_electricity,
        district,
        city,
        area,
        b.address !== undefined ? sanitize(b.address) : existing.address,
        location,
        b.google_link !== undefined ? sanitize(b.google_link) : existing.google_link,
        b.latitude !== undefined ? (b.latitude ? parseFloat(b.latitude) : null) : existing.latitude,
        b.longitude !== undefined ? (b.longitude ? parseFloat(b.longitude) : null) : existing.longitude,
        b.price !== undefined ? Number(b.price) : existing.price,
        b.currency !== undefined ? (b.currency === 'LKR' ? 'LKR' : 'USD') : existing.currency,
        b.advance_payment !== undefined ? parseFloat(b.advance_payment) || 0 : existing.advance_payment,
        b.price_negotiable !== undefined ? (b.price_negotiable ? 1 : 0) : existing.price_negotiable,
        b.facilities !== undefined ? JSON.stringify(b.facilities) : existing.facilities_json,
        nextStatus,
        id,
      ]
    );

    if (Array.isArray(b.images)) {
      db.run('DELETE FROM house_images WHERE house_id = ?', [id]);
      b.images.forEach((img, idx) => {
        const url = typeof img === 'string' ? img : img.image_url || img.url;
        if (!url) return;
        db.run(
          'INSERT INTO house_images (house_id, image_url, alt_text, sort_order, is_primary) VALUES (?, ?, ?, ?, ?)',
          [id, url, sanitize(img.alt_text || `${b.title || existing.title} – View ${idx + 1}`), idx, idx === 0 ? 1 : 0]
        );
      });
    }

    saveDb();
    const updated = queryOne('SELECT * FROM houses WHERE id = ?', [id]);
    res.json({ success: true, data: formatHouseRow(updated) });
  } catch (err) {
    console.error('Update property error:', err);
    res.status(500).json({ success: false, error: 'Failed to update property.' });
  }
});

router.delete('/owner/houses/:id', authenticate, requireRole('owner', 'admin'), (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) return res.status(400).json({ success: false, error: 'Invalid property ID.' });

    const existing = queryOne('SELECT * FROM houses WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ success: false, error: 'Property not found.' });

    if (req.user.role !== 'admin' && existing.owner_id !== req.user.id) {
      return res.status(403).json({ success: false, error: 'You can only delete your own listings.' });
    }

    const db = getDb();
    db.run('DELETE FROM house_images WHERE house_id = ?', [id]);
    db.run('DELETE FROM favorites WHERE house_id = ?', [id]);
    db.run('UPDATE bookings SET house_id = NULL WHERE house_id = ?', [id]);
    db.run('UPDATE messages SET house_id = NULL WHERE house_id = ?', [id]);
    db.run('DELETE FROM houses WHERE id = ?', [id]);
    saveDb();

    res.json({ success: true, message: 'Property listing deleted.' });
  } catch (err) {
    console.error('Delete property error:', err);
    res.status(500).json({ success: false, error: 'Failed to delete property.' });
  }
});

router.get('/owner/inquiries', authenticate, requireRole('owner', 'admin'), (req, res) => {
  try {
    const bookings = queryAll(
      `SELECT b.*, h.title AS house_title, h.listing_type, h.location AS house_location
       FROM bookings b
       JOIN houses h ON b.house_id = h.id
       WHERE h.owner_id = ?
       ORDER BY b.created_at DESC`,
      [req.user.id]
    );
    const messages = queryAll(
      `SELECT m.*, h.title AS house_title
       FROM messages m
       JOIN houses h ON m.house_id = h.id
       WHERE h.owner_id = ?
       ORDER BY m.created_at DESC`,
      [req.user.id]
    );
    res.json({ success: true, data: { bookings, messages } });
  } catch (err) {
    console.error('Owner inquiries error:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch inquiries.' });
  }
});

router.patch('/owner/bookings/:id', authenticate, requireRole('owner', 'admin'), (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { status } = req.body;
    const valid = ['pending', 'confirmed', 'completed', 'cancelled'];
    if (!valid.includes(status)) {
      return res.status(400).json({ success: false, error: 'Invalid booking status.' });
    }

    const booking = queryOne(
      `SELECT b.*, h.owner_id FROM bookings b LEFT JOIN houses h ON b.house_id = h.id WHERE b.id = ?`,
      [id]
    );
    if (!booking) return res.status(404).json({ success: false, error: 'Booking not found.' });
    if (req.user.role !== 'admin' && booking.owner_id !== req.user.id) {
      return res.status(403).json({ success: false, error: 'Unauthorized.' });
    }

    const db = getDb();
    db.run('UPDATE bookings SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [status, id]);
    saveDb();
    res.json({ success: true, status });
  } catch (err) {
    console.error('Booking status error:', err);
    res.status(500).json({ success: false, error: 'Failed to update booking.' });
  }
});

router.patch('/owner/messages/:id', authenticate, requireRole('owner', 'admin'), (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { is_read, reply } = req.body;
    const msg = queryOne(
      `SELECT m.*, h.owner_id FROM messages m LEFT JOIN houses h ON m.house_id = h.id WHERE m.id = ?`,
      [id]
    );
    if (!msg) return res.status(404).json({ success: false, error: 'Message not found.' });
    if (req.user.role !== 'admin' && msg.owner_id !== req.user.id) {
      return res.status(403).json({ success: false, error: 'Unauthorized.' });
    }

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
    console.error('Update message error:', err);
    res.status(500).json({ success: false, error: 'Failed to update message.' });
  }
});

// ═════════════════════════════════════════════════════════════
// PUBLIC BOOKING & MESSAGE ROUTES (Preserved & Enhanced)
// ═════════════════════════════════════════════════════════════

router.post('/bookings', optionalAuth, (req, res) => {
  try {
    const db = getDb();
    const { house_id, full_name, phone, email, preferred_date, visit_time, message } = req.body;

    const errors = [];
    if (!full_name || full_name.trim().length < 2) errors.push('Full name is required (min 2 characters).');
    if (!phone || !isValidPhone(phone)) errors.push('Valid phone number is required.');
    if (!email || !isValidEmail(email)) errors.push('Valid email address is required.');
    if (!house_id) errors.push('Please select a property.');

    if (errors.length > 0) {
      return res.status(400).json({ success: false, error: errors[0], errors });
    }

    const houseIdNum = parseInt(house_id, 10);
    const house = queryOne('SELECT id, owner_id FROM houses WHERE id = ?', [houseIdNum]);

    db.run(
      `INSERT INTO bookings (house_id, user_id, owner_id, full_name, phone, email, preferred_date, visit_time, message)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        houseIdNum,
        req.user?.id || null,
        house?.owner_id || null,
        sanitize(full_name),
        sanitize(phone),
        sanitize(email),
        sanitize(preferred_date || ''),
        sanitize(visit_time || ''),
        sanitize(message || ''),
      ]
    );

    saveDb();
    const idResult = db.exec('SELECT last_insert_rowid()');
    const bookingId = idResult[0]?.values[0]?.[0];

    res.status(201).json({
      success: true,
      message: 'Booking request submitted successfully! The property owner will contact you shortly.',
      bookingId,
    });
  } catch (err) {
    console.error('Error creating booking:', err);
    res.status(500).json({ success: false, error: 'Failed to submit booking.' });
  }
});

router.post('/messages', optionalAuth, (req, res) => {
  try {
    const db = getDb();
    const { house_id, full_name, phone, email, subject, message } = req.body;

    const errors = [];
    if (!full_name || full_name.trim().length < 2) errors.push('Full name is required (min 2 characters).');
    if (!email || !isValidEmail(email)) errors.push('Valid email address is required.');
    if (!message || message.trim().length < 5) errors.push('Message is required (min 5 characters).');

    if (errors.length > 0) {
      return res.status(400).json({ success: false, error: errors[0], errors });
    }

    const houseIdNum = house_id ? parseInt(house_id, 10) : null;
    const house = houseIdNum ? queryOne('SELECT id, owner_id FROM houses WHERE id = ?', [houseIdNum]) : null;

    db.run(
      `INSERT INTO messages (house_id, user_id, owner_id, full_name, phone, email, subject, message)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        houseIdNum,
        req.user?.id || null,
        house?.owner_id || null,
        sanitize(full_name),
        sanitize(phone || ''),
        sanitize(email),
        sanitize(subject || ''),
        sanitize(message),
      ]
    );

    saveDb();
    const idResult = db.exec('SELECT last_insert_rowid()');
    const messageId = idResult[0]?.values[0]?.[0];

    res.status(201).json({
      success: true,
      message: 'Your message has been sent successfully! We will get back to you soon.',
      messageId,
    });
  } catch (err) {
    console.error('Error creating message:', err);
    res.status(500).json({ success: false, error: 'Failed to send message.' });
  }
});

router.get('/my/inquiries', authenticate, (req, res) => {
  try {
    const bookings = queryAll(
      `SELECT b.*, h.title AS house_title, h.location AS house_location
       FROM bookings b
       LEFT JOIN houses h ON b.house_id = h.id
       WHERE b.user_id = ? OR LOWER(b.email) = LOWER(?)
       ORDER BY b.created_at DESC`,
      [req.user.id, req.user.email]
    );
    const messages = queryAll(
      `SELECT m.*, h.title AS house_title
       FROM messages m
       LEFT JOIN houses h ON m.house_id = h.id
       WHERE m.user_id = ? OR LOWER(m.email) = LOWER(?)
       ORDER BY m.created_at DESC`,
      [req.user.id, req.user.email]
    );
    res.json({ success: true, data: { bookings, messages } });
  } catch (err) {
    console.error('My inquiries error:', err);
    res.status(500).json({ success: false, error: 'Failed to load inquiries.' });
  }
});

// ═════════════════════════════════════════════════════════════
// ADMIN MODERATION & ANALYTICS ROUTES
// ═════════════════════════════════════════════════════════════

router.get('/admin/overview', authenticate, requireRole('admin'), (req, res) => {
  try {
    const stats = {
      totalHouses: queryOne('SELECT COUNT(*) AS c FROM houses')?.c || 0,
      approvedHouses: queryOne("SELECT COUNT(*) AS c FROM houses WHERE status = 'approved'")?.c || 0,
      pendingHouses: queryOne("SELECT COUNT(*) AS c FROM houses WHERE status = 'pending'")?.c || 0,
      rentedOrSold: queryOne("SELECT COUNT(*) AS c FROM houses WHERE status IN ('rented', 'sold')")?.c || 0,
      totalUsers: queryOne('SELECT COUNT(*) AS c FROM users')?.c || 0,
      totalOwners: queryOne("SELECT COUNT(*) AS c FROM users WHERE role = 'owner'")?.c || 0,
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

router.get('/admin/houses', authenticate, requireRole('admin'), (req, res) => {
  try {
    const houses = queryAll(`
      SELECT h.*, u.name AS owner_name, u.email AS owner_email,
             (SELECT image_url FROM house_images WHERE house_id = h.id ORDER BY is_primary DESC, sort_order ASC, id ASC LIMIT 1) AS thumbnail
      FROM houses h
      LEFT JOIN users u ON h.owner_id = u.id
      ORDER BY h.id DESC
    `);
    res.json({ success: true, data: houses.map(h => formatHouseRow(h)) });
  } catch (err) {
    console.error('Admin houses error:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch listings.' });
  }
});

router.patch('/admin/houses/:id', authenticate, requireRole('admin'), (req, res) => {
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
      db.run('UPDATE houses SET is_featured = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [is_featured ? 1 : 0, id]);
    }
    saveDb();
    res.json({ success: true });
  } catch (err) {
    console.error('Admin update house error:', err);
    res.status(500).json({ success: false, error: 'Failed to update listing.' });
  }
});

router.get('/admin/users', authenticate, requireRole('admin'), (req, res) => {
  try {
    const users = queryAll(`
      SELECT u.id, u.name, u.email, u.phone, u.role, u.district, u.is_active, u.created_at,
             (SELECT COUNT(*) FROM houses WHERE owner_id = u.id) AS listings_count
      FROM users u
      ORDER BY u.id DESC
    `);
    res.json({ success: true, data: users });
  } catch (err) {
    console.error('Admin users error:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch users.' });
  }
});

router.patch('/admin/users/:id', authenticate, requireRole('admin'), (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { is_active, role } = req.body;
    const db = getDb();

    if (is_active !== undefined) {
      db.run('UPDATE users SET is_active = ? WHERE id = ?', [is_active ? 1 : 0, id]);
    }
    if (role && ['buyer', 'owner', 'admin'].includes(role)) {
      db.run('UPDATE users SET role = ? WHERE id = ?', [role, id]);
    }
    saveDb();
    res.json({ success: true });
  } catch (err) {
    console.error('Admin user update error:', err);
    res.status(500).json({ success: false, error: 'Failed to update user.' });
  }
});

router.get('/admin/bookings', authenticate, requireRole('admin'), (req, res) => {
  try {
    const bookings = queryAll(`
      SELECT b.*, h.title AS house_title
      FROM bookings b
      LEFT JOIN houses h ON b.house_id = h.id
      ORDER BY b.created_at DESC
    `);
    res.json({ success: true, data: bookings });
  } catch (err) {
    console.error('Error fetching bookings:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch bookings.' });
  }
});

router.patch('/admin/bookings/:id', authenticate, requireRole('admin'), (req, res) => {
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

router.get('/admin/messages', authenticate, requireRole('admin'), (req, res) => {
  try {
    const messages = queryAll(`
      SELECT m.*, h.title AS house_title
      FROM messages m
      LEFT JOIN houses h ON m.house_id = h.id
      ORDER BY m.created_at DESC
    `);
    res.json({ success: true, data: messages });
  } catch (err) {
    console.error('Error fetching messages:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch messages.' });
  }
});

router.patch('/admin/messages/:id', authenticate, requireRole('admin'), (req, res) => {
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
