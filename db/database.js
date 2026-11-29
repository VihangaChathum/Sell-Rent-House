/* =========================================================
 * Negombo House Rentals / Rent House – Database Module (sql.js)
 * Non-destructive schema migration preserving all existing
 * data in data/rentals.db while adding full marketplace tables.
 * ========================================================= */

const initSqlJs = require('sql.js');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');

const IS_VERCEL = Boolean(process.env.VERCEL);
const SEED_DB_PATH = path.join(__dirname, '..', 'data', 'rentals.db');
const DB_PATH = IS_VERCEL ? '/tmp/rentals.db' : SEED_DB_PATH;

let db = null;
let initPromise = null;

/**
 * Check if a column exists on a table.
 */
function getTableColumns(tableName) {
  const res = db.exec(`PRAGMA table_info(${tableName})`);
  if (!res[0]) return new Set();
  return new Set(res[0].values.map(row => row[1]));
}

/**
 * Safely add a column if it does not already exist.
 */
function ensureColumn(tableName, columnName, definition) {
  const cols = getTableColumns(tableName);
  if (!cols.has(columnName)) {
    db.run(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${definition}`);
  }
}

/**
 * Query helper returning single scalar value.
 */
function queryScalar(sql, params = []) {
  const stmt = db.prepare(sql);
  if (params.length) stmt.bind(params);
  let val = null;
  if (stmt.step()) {
    const row = stmt.get();
    val = row[0];
  }
  stmt.free();
  return val;
}

/**
 * Initialize the database – create tables, migrate columns, seed defaults.
 */
async function init() {
  if (db) return db;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const dataDir = path.dirname(DB_PATH);
    if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

    const SQL = await initSqlJs({
      locateFile: file => path.join(path.dirname(require.resolve('sql.js')), file),
    });

    if (fs.existsSync(DB_PATH)) {
      const fileBuffer = fs.readFileSync(DB_PATH);
      db = new SQL.Database(fileBuffer);
    } else if (IS_VERCEL && fs.existsSync(SEED_DB_PATH)) {
      const fileBuffer = fs.readFileSync(SEED_DB_PATH);
      db = new SQL.Database(fileBuffer);
    } else {
      db = new SQL.Database();
    }

  db.run('PRAGMA foreign_keys = ON');

  // ── Core Existing Tables ───────────────────────────────────
  db.run(`
    CREATE TABLE IF NOT EXISTS houses (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      title           TEXT    NOT NULL,
      price           REAL    NOT NULL,
      description     TEXT,
      bedrooms        INTEGER,
      bathrooms       INTEGER,
      has_kitchen     INTEGER DEFAULT 1,
      has_parking     INTEGER DEFAULT 1,
      has_water       INTEGER DEFAULT 1,
      has_electricity INTEGER DEFAULT 1,
      location        TEXT    DEFAULT 'Negombo, Sri Lanka',
      google_link     TEXT,
      created_at      DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS house_images (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      house_id   INTEGER NOT NULL,
      image_url  TEXT    NOT NULL,
      alt_text   TEXT,
      sort_order INTEGER DEFAULT 0,
      FOREIGN KEY (house_id) REFERENCES houses(id)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS bookings (
      id             INTEGER PRIMARY KEY AUTOINCREMENT,
      house_id       INTEGER,
      full_name      TEXT NOT NULL,
      phone          TEXT NOT NULL,
      email          TEXT NOT NULL,
      preferred_date TEXT,
      message        TEXT,
      status         TEXT DEFAULT 'pending',
      created_at     DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (house_id) REFERENCES houses(id)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS messages (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      house_id   INTEGER,
      full_name  TEXT NOT NULL,
      phone      TEXT,
      email      TEXT NOT NULL,
      message    TEXT NOT NULL,
      is_read    INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (house_id) REFERENCES houses(id)
    )
  `);

  // ── New Marketplace Tables ─────────────────────────────────
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      name          TEXT NOT NULL,
      email         TEXT NOT NULL UNIQUE,
      phone         TEXT,
      password_hash TEXT NOT NULL,
      role          TEXT NOT NULL DEFAULT 'buyer',
      avatar        TEXT,
      district      TEXT DEFAULT 'Gampaha',
      bio           TEXT,
      is_active     INTEGER DEFAULT 1,
      created_at    DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS favorites (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id    INTEGER NOT NULL,
      house_id   INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(user_id, house_id)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS app_meta (
      key   TEXT PRIMARY KEY,
      value TEXT
    )
  `);

  // ── Non-Destructive Column Migrations ──────────────────────
  const houseMigrations = [
    ['owner_id', 'INTEGER'],
    ['category', "TEXT DEFAULT 'Residential'"],
    ['listing_type', "TEXT DEFAULT 'rent'"],
    ['property_type', "TEXT DEFAULT 'Villa'"],
    ['currency', "TEXT DEFAULT 'USD'"],
    ['price_negotiable', 'INTEGER DEFAULT 0'],
    ['advance_payment', 'REAL DEFAULT 0'],
    ['floors', 'INTEGER DEFAULT 1'],
    ['house_size', 'INTEGER DEFAULT 1800'],
    ['land_size', 'REAL DEFAULT 12'],
    ['furnishing', "TEXT DEFAULT 'Furnished'"],
    ['district', "TEXT DEFAULT 'Gampaha'"],
    ['city', "TEXT DEFAULT 'Negombo'"],
    ['area', "TEXT DEFAULT ''"],
    ['address', "TEXT DEFAULT ''"],
    ['latitude', 'REAL'],
    ['longitude', 'REAL'],
    ['facilities_json', "TEXT DEFAULT '[]'"],
    ['status', "TEXT DEFAULT 'approved'"],
    ['is_featured', 'INTEGER DEFAULT 0'],
    ['views', 'INTEGER DEFAULT 0'],
    ['updated_at', 'DATETIME'],
  ];

  for (const [col, def] of houseMigrations) {
    ensureColumn('houses', col, def);
  }

  ensureColumn('house_images', 'is_primary', 'INTEGER DEFAULT 0');
  ensureColumn('bookings', 'user_id', 'INTEGER');
  ensureColumn('bookings', 'owner_id', 'INTEGER');
  ensureColumn('bookings', 'visit_time', 'TEXT');
  ensureColumn('bookings', 'updated_at', 'DATETIME');
  ensureColumn('messages', 'user_id', 'INTEGER');
  ensureColumn('messages', 'owner_id', 'INTEGER');
  ensureColumn('messages', 'subject', 'TEXT');
  ensureColumn('messages', 'reply', 'TEXT');
  ensureColumn('messages', 'replied_at', 'DATETIME');

  // ── Seed Initial Houses (only if houses table is empty) ────
  const houseCount = queryScalar('SELECT COUNT(*) FROM houses') || 0;
  if (houseCount === 0) {
    seedInitialVillas();
  }

  // ── Seed Default Users (non-destructive) ───────────────────
  seedDefaultUsers();

  // ── Enrich Existing Villas & Seed Marketplace Samples Once ─
  migrateExistingMarketplaceData();

  saveDb();
  console.log('✅ Database initialized successfully.');
  return db;
  })();

  return initPromise;
}

/**
 * Save database to disk (or /tmp on Vercel).
 */
function saveDb() {
  if (!db) return;
  try {
    const data = db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(DB_PATH, buffer);
  } catch (err) {
    console.warn('Warning: could not persist DB to disk:', err.message);
  }
}

/**
 * Seed the original 3 Negombo villas if DB is brand new.
 */
function seedInitialVillas() {
  const houses = [
    {
      title: 'DALUWAKOTUWA VILLA',
      price: 995,
      description:
        'A beautifully designed modern family house located in a quiet residential area of Negombo. Features spacious rooms, a well-equipped kitchen, private parking, and a lovely garden. Perfect for families looking for comfort and convenience, just 10 minutes from Negombo beach and close to schools, markets, and public transport.',
      bedrooms: 3,
      bathrooms: 2,
      has_kitchen: 1,
      has_parking: 1,
      has_water: 1,
      has_electricity: 1,
      location: 'Daluwakotuwa, Negombo, Sri Lanka',
      google_link:
        'https://www.google.com/search?kgmid=/g/11y19j47nv&hl=en-LK&q=Indrajithhome&shndl=17&source=sh/x/kp/osrp/m1/2&kgs=56e086c4aa6c7d85&shem=shrtsdl&utm_source=shrtsdl,sh/x/kp/osrp/m1/2',
      images: [
        { url: '/images/DALUWAKOTUWA VILLA/1.jpg', alt: 'DALUWAKOTUWA VILLA – View 1' },
        { url: '/images/DALUWAKOTUWA VILLA/2.jpg', alt: 'DALUWAKOTUWA VILLA – View 2' },
        { url: '/images/DALUWAKOTUWA VILLA/3.jpg', alt: 'DALUWAKOTUWA VILLA – View 3' },
        { url: '/images/DALUWAKOTUWA VILLA/4.jpg', alt: 'DALUWAKOTUWA VILLA – View 4' },
        { url: '/images/DALUWAKOTUWA VILLA/5.jpg', alt: 'DALUWAKOTUWA VILLA – View 5' },
        { url: '/images/DALUWAKOTUWA VILLA/6.jpg', alt: 'DALUWAKOTUWA VILLA – View 6' },
      ],
    },
    {
      title: 'KOCHCHIKADE VILLA',
      price: 695,
      description:
        'A charming beach-style villa with tropical vibes, located just a short walk from the Negombo coastline. Features natural wooden finishes, open-plan living, and a serene garden. Ideal for couples or small families who love the coastal lifestyle. Enjoy ocean breezes and stunning sunsets from the comfort of your own home.',
      bedrooms: 2,
      bathrooms: 1,
      has_kitchen: 1,
      has_parking: 1,
      has_water: 1,
      has_electricity: 1,
      location: 'Kochchikade, Negombo, Sri Lanka',
      google_link:
        'https://www.google.lk/search?kgmid=/g/11mkxtwzjr&hl=en-LK&q=Indrajith+Home&shndl=17&source=sh/x/kp/osrp/m1/2&kgs=ae74a70adbd7f374&shem=shrtsdl&utm_source=shrtsdl,sh/x/kp/osrp/m1/2',
      images: [
        { url: '/images/KOCHCHIKADE VILLA/1.jpg', alt: 'KOCHCHIKADE VILLA – View 1' },
        { url: '/images/KOCHCHIKADE VILLA/2.jpg', alt: 'KOCHCHIKADE VILLA – View 2' },
        { url: '/images/KOCHCHIKADE VILLA/3.jpg', alt: 'KOCHCHIKADE VILLA – View 3' },
        { url: '/images/KOCHCHIKADE VILLA/4.jpg', alt: 'KOCHCHIKADE VILLA – View 4' },
        { url: '/images/KOCHCHIKADE VILLA/5.jpg', alt: 'KOCHCHIKADE VILLA – View 5' },
        { url: '/images/KOCHCHIKADE VILLA/6.jpg', alt: 'KOCHCHIKADE VILLA – View 6' },
      ],
    },
    {
      title: 'PALANGATHURE VILLA',
      price: 995,
      description:
        "A premium two-story home set in a lush tropical garden in one of Negombo's finest neighborhoods. Featuring 4 spacious bedrooms, 3 modern bathrooms, a gourmet kitchen, and ample parking for multiple vehicles. The expansive garden offers a private retreat with space for outdoor dining and relaxation. Close to international schools and Negombo town centre.",
      bedrooms: 4,
      bathrooms: 3,
      has_kitchen: 1,
      has_parking: 1,
      has_water: 1,
      has_electricity: 1,
      location: 'Palangathure, Negombo, Sri Lanka',
      google_link:
        'https://www.google.com/search?kgmid=/g/11ylplh23s&hl=en-LK&q=Indrajith+Home+%231&shndl=17&source=sh/x/kp/osrp/m1/2&kgs=7618554f087b24be&shem=shrtsdl&utm_source=shrtsdl,sh/x/kp/osrp/m1/2',
      images: [
        { url: '/images/PALANGATHURE VILLA/1.jpg', alt: 'PALANGATHURE VILLA – View 1' },
        { url: '/images/PALANGATHURE VILLA/2.jpg', alt: 'PALANGATHURE VILLA – View 2' },
        { url: '/images/PALANGATHURE VILLA/3.jpg', alt: 'PALANGATHURE VILLA – View 3' },
        { url: '/images/PALANGATHURE VILLA/4.jpg', alt: 'PALANGATHURE VILLA – View 4' },
        { url: '/images/PALANGATHURE VILLA/5.jpg', alt: 'PALANGATHURE VILLA – View 5' },
        { url: '/images/PALANGATHURE VILLA/6.jpg', alt: 'PALANGATHURE VILLA – View 6' },
      ],
    },
  ];

  for (const h of houses) {
    db.run(
      `INSERT INTO houses (title, price, description, bedrooms, bathrooms, has_kitchen, has_parking, has_water, has_electricity, location, google_link)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        h.title,
        h.price,
        h.description,
        h.bedrooms,
        h.bathrooms,
        h.has_kitchen,
        h.has_parking,
        h.has_water,
        h.has_electricity,
        h.location,
        h.google_link,
      ]
    );

    const houseId = queryScalar('SELECT last_insert_rowid()');
    h.images.forEach((img, i) => {
      db.run(
        'INSERT INTO house_images (house_id, image_url, alt_text, sort_order, is_primary) VALUES (?, ?, ?, ?, ?)',
        [houseId, img.url, img.alt, i, i === 0 ? 1 : 0]
      );
    });
  }
}

/**
 * Ensure default admin, owner, and buyer accounts exist.
 */
function seedDefaultUsers() {
  const existingUsers = queryScalar('SELECT COUNT(*) FROM users') || 0;
  if (existingUsers > 0) return;

  const saltRounds = 10;
  const users = [
    {
      name: 'Marketplace Admin',
      email: 'admin@negomborentals.lk',
      phone: '+94 31 223 4567',
      password_hash: bcrypt.hashSync('admin123', saltRounds),
      role: 'admin',
      district: 'Gampaha',
      bio: 'Platform administrator for NegomboRentals / Rent House Marketplace.',
    },
    {
      name: 'Indrajith Fernando',
      email: 'indrajithhomelk@gmail.com',
      phone: '+33665206412',
      password_hash: bcrypt.hashSync('owner123', saltRounds),
      role: 'owner',
      district: 'Gampaha',
      bio: 'Verified villa owner in Negombo offering family-friendly coastal & garden residences.',
    },
    {
      name: 'Kasun Perera',
      email: 'buyer@negomborentals.lk',
      phone: '+94 77 456 7890',
      password_hash: bcrypt.hashSync('buyer123', saltRounds),
      role: 'buyer',
      district: 'Colombo',
      bio: 'Looking for modern coastal and suburban homes in Sri Lanka.',
    },
  ];

  for (const u of users) {
    db.run(
      `INSERT INTO users (name, email, phone, password_hash, role, district, bio)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [u.name, u.email, u.phone, u.password_hash, u.role, u.district, u.bio]
    );
  }
}

/**
 * One-time non-destructive enrichment for existing villas + sample marketplace listings
 * covering Buy/Sale, Apartments, Luxury, and Popular Sri Lankan Districts.
 */
function migrateExistingMarketplaceData() {
  const done = queryScalar("SELECT value FROM app_meta WHERE key = 'marketplace_v2_seeded'");
  if (done === '1') return;

  const defaultOwnerId =
    queryScalar("SELECT id FROM users WHERE role = 'owner' ORDER BY id LIMIT 1") || 2;

  // Attach unowned existing houses to default owner & enrich metadata without deleting anything
  db.run('UPDATE houses SET owner_id = ? WHERE owner_id IS NULL', [defaultOwnerId]);

  // Enrich the original 3 villas cleanly if they still have generic defaults
  const villaMeta = [
    {
      title: 'DALUWAKOTUWA VILLA',
      area: 'Daluwakotuwa',
      city: 'Negombo',
      district: 'Gampaha',
      address: 'Daluwakotuwa Road, Negombo',
      category: 'Luxury',
      listing_type: 'rent',
      property_type: 'Villa',
      house_size: 2450,
      land_size: 18,
      floors: 1,
      furnishing: 'Furnished',
      advance_payment: 1990,
      price_negotiable: 1,
      is_featured: 1,
      views: 342,
      latitude: 7.2412,
      longitude: 79.8456,
      facilities_json: JSON.stringify(['Air Conditioning', 'Garden', 'WiFi Ready', 'Hot Water', 'Private Gate', 'CCTV']),
    },
    {
      title: 'KOCHCHIKADE VILLA',
      area: 'Kochchikade',
      city: 'Negombo',
      district: 'Gampaha',
      address: 'Beach Access Lane, Kochchikade, Negombo',
      category: 'Vacation',
      listing_type: 'rent',
      property_type: 'Villa',
      house_size: 1650,
      land_size: 12,
      floors: 1,
      furnishing: 'Furnished',
      advance_payment: 1390,
      price_negotiable: 1,
      is_featured: 1,
      views: 289,
      latitude: 7.2695,
      longitude: 79.8421,
      facilities_json: JSON.stringify(['Ocean Breeze', 'Garden', 'WiFi Ready', 'Air Conditioning', 'Outdoor Patio']),
    },
    {
      title: 'PALANGATHURE VILLA',
      area: 'Palangathure',
      city: 'Negombo',
      district: 'Gampaha',
      address: 'Palangathure Avenue, Kochchikade, Negombo',
      category: 'Luxury',
      listing_type: 'rent',
      property_type: 'Villa',
      house_size: 3200,
      land_size: 24,
      floors: 2,
      furnishing: 'Furnished',
      advance_payment: 1990,
      price_negotiable: 0,
      is_featured: 1,
      views: 418,
      latitude: 7.2591,
      longitude: 79.8439,
      facilities_json: JSON.stringify(['Air Conditioning', 'Lush Garden', 'Multi-Car Parking', 'Hot Water', 'Balcony', 'Security']),
    },
  ];

  for (const v of villaMeta) {
    db.run(
      `UPDATE houses
       SET area = ?, city = ?, district = ?, address = ?, category = ?, listing_type = ?,
           property_type = ?, house_size = ?, land_size = ?, floors = ?, furnishing = ?,
           advance_payment = ?, price_negotiable = ?, is_featured = ?,
           views = CASE WHEN views = 0 THEN ? ELSE views END,
           latitude = ?, longitude = ?, facilities_json = ?, status = COALESCE(status, 'approved')
       WHERE title = ?`,
      [
        v.area,
        v.city,
        v.district,
        v.address,
        v.category,
        v.listing_type,
        v.property_type,
        v.house_size,
        v.land_size,
        v.floors,
        v.furnishing,
        v.advance_payment,
        v.price_negotiable,
        v.is_featured,
        v.views,
        v.latitude,
        v.longitude,
        v.facilities_json,
        v.title,
      ]
    );
  }

  // Seed 6 additional marketplace listings (Rent, Sale, Apartments, Luxury) reusing existing verified photography
  const sampleListings = [
    {
      title: 'NEWHAVEN OCEANVIEW APARTMENT',
      price: 850,
      currency: 'USD',
      listing_type: 'rent',
      property_type: 'Apartment',
      category: 'Residential',
      description:
        'Contemporary 2-bedroom sea-facing apartment along Lewis Place, Negombo. Includes rooftop pool access, backup generator, 24/7 security, and underground parking.',
      bedrooms: 2,
      bathrooms: 2,
      floors: 1,
      house_size: 1350,
      land_size: 0,
      furnishing: 'Furnished',
      has_kitchen: 1,
      has_parking: 1,
      has_water: 1,
      has_electricity: 1,
      district: 'Gampaha',
      city: 'Negombo',
      area: 'Lewis Place',
      address: '118 Lewis Place, Negombo',
      location: 'Lewis Place, Negombo, Sri Lanka',
      advance_payment: 1700,
      price_negotiable: 1,
      is_featured: 1,
      views: 194,
      latitude: 7.2248,
      longitude: 79.8404,
      facilities_json: JSON.stringify(['Swimming Pool', 'Elevator', '24/7 Security', 'Air Conditioning', 'Balcony', 'Gym']),
      images: ['/images/KOCHCHIKADE VILLA/2.jpg', '/images/KOCHCHIKADE VILLA/3.jpg', '/images/KOCHCHIKADE VILLA/4.jpg'],
    },
    {
      title: 'CINNAMON GARDENS HERITAGE RESIDENCE',
      price: 285000,
      currency: 'USD',
      listing_type: 'sale',
      property_type: 'House',
      category: 'Luxury',
      description:
        'Architect-designed two-story residence in Colombo 07 featuring teak woodwork, manicured courtyard garden, maids quarters, solar hot water, and covered parking for 3 vehicles.',
      bedrooms: 4,
      bathrooms: 4,
      floors: 2,
      house_size: 3800,
      land_size: 16.5,
      furnishing: 'Semi-Furnished',
      has_kitchen: 1,
      has_parking: 1,
      has_water: 1,
      has_electricity: 1,
      district: 'Colombo',
      city: 'Colombo 07',
      area: 'Cinnamon Gardens',
      address: '24 Ward Place Lane, Colombo 07',
      location: 'Cinnamon Gardens, Colombo, Sri Lanka',
      advance_payment: 0,
      price_negotiable: 1,
      is_featured: 1,
      views: 512,
      latitude: 6.9125,
      longitude: 79.8647,
      facilities_json: JSON.stringify(['Solar Power', 'Garden', 'CCTV', 'Maid Quarters', 'Air Conditioning', 'Hot Water']),
      images: ['/images/PALANGATHURE VILLA/1.jpg', '/images/PALANGATHURE VILLA/2.jpg', '/images/PALANGATHURE VILLA/4.jpg'],
    },
    {
      title: 'ETHTHUKALA MODERN FAMILY HOME',
      price: 145000,
      currency: 'USD',
      listing_type: 'sale',
      property_type: 'House',
      category: 'Residential',
      description:
        'Move-in ready 3-bedroom family house for sale in Eththukala, Negombo. Clear deeds, tiled living spaces, modern pantry kitchen, boundary wall, and roller gate.',
      bedrooms: 3,
      bathrooms: 2,
      floors: 2,
      house_size: 2150,
      land_size: 14,
      furnishing: 'Unfurnished',
      has_kitchen: 1,
      has_parking: 1,
      has_water: 1,
      has_electricity: 1,
      district: 'Gampaha',
      city: 'Negombo',
      area: 'Eththukala',
      address: '89 Poruthota Road, Eththukala, Negombo',
      location: 'Eththukala, Negombo, Sri Lanka',
      advance_payment: 0,
      price_negotiable: 1,
      is_featured: 0,
      views: 276,
      latitude: 7.2392,
      longitude: 79.8419,
      facilities_json: JSON.stringify(['Roller Gate', 'Clear Deeds', 'Garden', 'Balcony', 'Water Tank']),
      images: ['/images/DALUWAKOTUWA VILLA/1.jpg', '/images/DALUWAKOTUWA VILLA/3.jpg', '/images/DALUWAKOTUWA VILLA/5.jpg'],
    },
    {
      title: 'KANDY HILLSIDE LUXURY RETREAT',
      price: 195000,
      currency: 'USD',
      listing_type: 'sale',
      property_type: 'Villa',
      category: 'Luxury',
      description:
        'Serene hillside villa overlooking Hanthana mountain range, 12 minutes from Kandy City Centre. Features panoramic terraces, fireplace lounge, and lush terraced garden.',
      bedrooms: 4,
      bathrooms: 3,
      floors: 2,
      house_size: 3100,
      land_size: 28,
      furnishing: 'Furnished',
      has_kitchen: 1,
      has_parking: 1,
      has_water: 1,
      has_electricity: 1,
      district: 'Kandy',
      city: 'Kandy',
      area: 'Peradeniya Road',
      address: '15 Hillcrest Mawatha, Kandy',
      location: 'Peradeniya Road, Kandy, Sri Lanka',
      advance_payment: 0,
      price_negotiable: 1,
      is_featured: 1,
      views: 315,
      latitude: 7.2741,
      longitude: 80.6143,
      facilities_json: JSON.stringify(['Mountain View', 'Terrace', 'Garden', 'Hot Water', 'Private Parking']),
      images: ['/images/PALANGATHURE VILLA/3.jpg', '/images/PALANGATHURE VILLA/5.jpg', '/images/PALANGATHURE VILLA/6.jpg'],
    },
    {
      title: 'GALLE FORT BOUTIQUE APARTMENT',
      price: 1150,
      currency: 'USD',
      listing_type: 'rent',
      property_type: 'Apartment',
      category: 'Luxury',
      description:
        'Restored colonial-inspired apartment within walking distance of Galle Fort ramparts. High ceilings, courtyard breeze, fiber Wi-Fi, and designer kitchen.',
      bedrooms: 2,
      bathrooms: 2,
      floors: 1,
      house_size: 1450,
      land_size: 0,
      furnishing: 'Furnished',
      has_kitchen: 1,
      has_parking: 1,
      has_water: 1,
      has_electricity: 1,
      district: 'Galle',
      city: 'Galle',
      area: 'Galle Fort',
      address: '7 Pedlar Street, Galle Fort',
      location: 'Galle Fort, Galle, Sri Lanka',
      advance_payment: 2300,
      price_negotiable: 0,
      is_featured: 0,
      views: 229,
      latitude: 6.0267,
      longitude: 80.217,
      facilities_json: JSON.stringify(['WiFi Ready', 'Air Conditioning', 'Heritage Architecture', 'Hot Water']),
      images: ['/images/KOCHCHIKADE VILLA/1.jpg', '/images/KOCHCHIKADE VILLA/5.jpg', '/images/KOCHCHIKADE VILLA/6.jpg'],
    },
    {
      title: 'WATTALA SKYLINE RESIDENCE',
      price: 550,
      currency: 'USD',
      listing_type: 'rent',
      property_type: 'Apartment',
      category: 'Residential',
      description:
        'Bright 2-bedroom apartment near Negombo-Colombo main road in Wattala. Easy access to highway entrance, supermarkets, and international schools.',
      bedrooms: 2,
      bathrooms: 1,
      floors: 1,
      house_size: 1100,
      land_size: 0,
      furnishing: 'Semi-Furnished',
      has_kitchen: 1,
      has_parking: 1,
      has_water: 1,
      has_electricity: 1,
      district: 'Gampaha',
      city: 'Wattala',
      area: 'Hekitta',
      address: '304 Negombo Road, Wattala',
      location: 'Hekitta, Wattala, Sri Lanka',
      advance_payment: 1100,
      price_negotiable: 1,
      is_featured: 0,
      views: 162,
      latitude: 6.9896,
      longitude: 79.8913,
      facilities_json: JSON.stringify(['Elevator', '24/7 Security', 'Balcony', 'Parking']),
      images: ['/images/DALUWAKOTUWA VILLA/2.jpg', '/images/DALUWAKOTUWA VILLA/4.jpg', '/images/DALUWAKOTUWA VILLA/6.jpg'],
    },
  ];

  for (const s of sampleListings) {
    const exists = queryScalar('SELECT id FROM houses WHERE title = ?', [s.title]);
    if (exists) continue;

    db.run(
      `INSERT INTO houses (
        owner_id, title, price, currency, listing_type, property_type, category,
        description, bedrooms, bathrooms, floors, house_size, land_size, furnishing,
        has_kitchen, has_parking, has_water, has_electricity,
        district, city, area, address, location, advance_payment, price_negotiable,
        is_featured, views, latitude, longitude, facilities_json, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'approved')`,
      [
        defaultOwnerId,
        s.title,
        s.price,
        s.currency,
        s.listing_type,
        s.property_type,
        s.category,
        s.description,
        s.bedrooms,
        s.bathrooms,
        s.floors,
        s.house_size,
        s.land_size,
        s.furnishing,
        s.has_kitchen,
        s.has_parking,
        s.has_water,
        s.has_electricity,
        s.district,
        s.city,
        s.area,
        s.address,
        s.location,
        s.advance_payment,
        s.price_negotiable,
        s.is_featured,
        s.views,
        s.latitude,
        s.longitude,
        s.facilities_json,
      ]
    );

    const houseId = queryScalar('SELECT last_insert_rowid()');
    s.images.forEach((url, idx) => {
      db.run(
        'INSERT INTO house_images (house_id, image_url, alt_text, sort_order, is_primary) VALUES (?, ?, ?, ?, ?)',
        [houseId, url, `${s.title} – View ${idx + 1}`, idx, idx === 0 ? 1 : 0]
      );
    });
  }

  db.run("INSERT OR REPLACE INTO app_meta (key, value) VALUES ('marketplace_v2_seeded', '1')");
}

function getDb() {
  return db;
}

module.exports = { init, getDb, saveDb };
