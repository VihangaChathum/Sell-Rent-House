/* =========================================================
 * Negombo House Rentals / Rent House – Express Server
 * Serves the React + Tailwind + shadcn/ui frontend (client/dist),
 * static property photography (/images, /uploads), and API routes (/api).
 * ========================================================= */

const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const { init } = require('./db/database');

const app = express();
const PORT = process.env.PORT || 3000;

// ── Middleware ────────────────────────────────────────────────
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Always serve property images & uploaded media from public/
app.use('/images', express.static(path.join(__dirname, 'public', 'images')));
app.use('/uploads', express.static(path.join(__dirname, 'public', 'uploads')));

// Serve built React app if available, otherwise fallback to public/
const clientDistDir = path.join(__dirname, 'client', 'dist');
const hasClientBuild = fs.existsSync(path.join(clientDistDir, 'index.html'));

if (hasClientBuild) {
  app.use(express.static(clientDistDir));
}
app.use(express.static(path.join(__dirname, 'public')));

// ── API Routes ───────────────────────────────────────────────
const apiRoutes = require('./routes/api');
app.use('/api', apiRoutes);

// ── Clean URL & Legacy HTML Routing ──────────────────────────
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/')) return next();

  const distIndex = path.join(clientDistDir, 'index.html');
  if (fs.existsSync(distIndex)) {
    return res.sendFile(distIndex);
  }

  // Fallback to legacy static HTML if React build hasn't run yet
  const legacyPages = ['houses', 'house-details', 'booking', 'admin'];
  const clean = req.path.replace(/^\/|\.html$/g, '');
  if (legacyPages.includes(clean)) {
    return res.sendFile(path.join(__dirname, 'public', `${clean}.html`));
  }
  return res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ── Error Handler ────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(err.status || 500).json({
    success: false,
    error: err.message || 'Internal server error',
  });
});

// ── Initialize Database & Start Server ───────────────────────
async function startServer() {
  try {
    await init();
    app.listen(PORT, () => {
      console.log(`🏠 Rent House / NegomboRentals server running at http://localhost:${PORT}`);
      console.log(`📂 Serving frontend from: ${hasClientBuild ? clientDistDir : path.join(__dirname, 'public')}`);
    });
  } catch (err) {
    console.error('❌ Failed to start server:', err);
    process.exit(1);
  }
}

startServer();
