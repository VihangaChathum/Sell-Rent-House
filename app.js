/* =========================================================
 * Negombo House Rentals / Rent House – Dual-Port Server
 * - Port 3000: Public Marketplace & Logged-in User Portal
 * - Port 4000: Isolated Admin Control Center (Separate Login)
 * Both share the initialized sql.js database instance.
 * ========================================================= */

const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const { init } = require('./db/database');

const PORT = process.env.PORT || 3000;
const ADMIN_PORT = process.env.ADMIN_PORT || 4000;

const clientDistDir = path.join(__dirname, 'client', 'dist');
const hasClientBuild = fs.existsSync(path.join(clientDistDir, 'index.html'));

function attachStaticFrontend(expressApp) {
  expressApp.use('/images', express.static(path.join(__dirname, 'public', 'images')));
  expressApp.use('/uploads', express.static(path.join(__dirname, 'public', 'uploads')));
  if (hasClientBuild) {
    expressApp.use(express.static(clientDistDir));
  }
  expressApp.use(express.static(path.join(__dirname, 'public')));
}

function attachSpaFallback(expressApp) {
  expressApp.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    const distIndex = path.join(clientDistDir, 'index.html');
    if (fs.existsSync(distIndex)) {
      return res.sendFile(distIndex);
    }
    return res.sendFile(path.join(__dirname, 'public', 'index.html'));
  });

  expressApp.use((err, req, res, next) => {
    console.error('Server error:', err);
    res.status(err.status || 500).json({
      success: false,
      error: err.message || 'Internal server error',
    });
  });
}

// ── 1. Marketplace App (Port 3000) ───────────────────────────
const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
attachStaticFrontend(app);
app.use('/api', require('./routes/api'));
attachSpaFallback(app);

// ── 2. Separate Admin App (Port 4000) ────────────────────────
const adminApp = express();
adminApp.use(cors());
adminApp.use(express.json({ limit: '10mb' }));
adminApp.use(express.urlencoded({ extended: true, limit: '10mb' }));
attachStaticFrontend(adminApp);
adminApp.use('/api/admin', require('./routes/adminApi'));
attachSpaFallback(adminApp);

// ── Initialize Database & Start Both Ports ───────────────────
async function startServers() {
  try {
    await init();
    app.listen(PORT, () => {
      console.log(`🏠 RentHub Marketplace running at http://localhost:${PORT}`);
    });
    adminApp.listen(ADMIN_PORT, () => {
      console.log(`🛡️  Separate Admin Panel running at http://localhost:${ADMIN_PORT}`);
    });
  } catch (err) {
    console.error('❌ Failed to start servers:', err);
    process.exit(1);
  }
}

startServers();
