/* =========================================================
 * Vercel Serverless API Handler (Free Tier Compatible)
 * Mounts both Marketplace (/api/*) and Admin (/api/admin/*)
 * on Vercel using shared sql.js initialization.
 * ========================================================= */

const express = require('express');
const cors = require('cors');
const { init } = require('../db/database');

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Ensure sql.js database is initialized before handling any API request
app.use(async (req, res, next) => {
  try {
    await init();
    next();
  } catch (err) {
    console.error('Database init error:', err);
    res.status(500).json({ success: false, error: 'Database initialization failed.' });
  }
});

app.use('/api/admin', require('../routes/adminApi'));
app.use('/api', require('../routes/api'));

app.use((err, req, res, next) => {
  console.error('API error:', err);
  res.status(err.status || 500).json({
    success: false,
    error: err.message || 'Internal server error',
  });
});

module.exports = app;
