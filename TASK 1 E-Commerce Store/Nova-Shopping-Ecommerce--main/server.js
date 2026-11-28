'use strict';

const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { promisify } = require('util');
const { DatabaseSync } = require('node:sqlite');

const scryptAsync = promisify(crypto.scrypt);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, 'data');
const DB_FILE = path.join(DATA_DIR, 'nova.db');
const PRODUCTS_SEED_FILE = path.join(DATA_DIR, 'products.json');

const TAX_RATE = 0.08;
const FREE_SHIPPING_CENTS = 7500;
const FLAT_SHIPPING_CENTS = 699;

const SESSION_COOKIE = 'nova_session';
const SESSION_DAYS = 30;
const SESSION_MS = SESSION_DAYS * 24 * 60 * 60 * 1000;
const COOKIE_SECURE = process.env.COOKIE_SECURE === 'true';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const CARD_BRANDS = [
  { brand: 'Visa', test: (number) => /^4/.test(number) },
  { brand: 'Mastercard', test: (number) => /^5[1-5]/.test(number) },
  { brand: 'Amex', test: (number) => /^3[47]/.test(number) },
  { brand: 'Discover', test: (number) => /^6(?:011|5)/.test(number) },
];

let db;

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function fail(res, status, message, details) {
  return res.status(status).json({ error: message, ...(details ? { details } : {}) });
}

const cents = (value) => Math.round(Number(value) * 100);
const dollars = (value) => Math.round(value) / 100;

const nowIso = () => new Date().toISOString();

function str(value) {
  return String(value == null ? '' : value).trim();
}

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

async function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = await scryptAsync(password, salt, 64);
  return `scrypt:${salt}:${derived.toString('hex')}`;
}

async function verifyPassword(password, stored) {
  const parts = String(stored || '').split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const derived = await scryptAsync(password, parts[1], 64);
  const expected = Buffer.from(parts[2], 'hex');
  return expected.length === derived.length && crypto.timingSafeEqual(expected, derived);
}

function readCookies(req) {
  const header = req.headers.cookie;
  const cookies = {};
  if (!header) return cookies;

  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index === -1) continue;
    const key = part.slice(0, index).trim();
    let value = part.slice(index + 1).trim();
    if (!key) continue;
    try {
      value = decodeURIComponent(value);
    } catch {
      /* Keep the raw value if it is not valid percent-encoding. */
    }
    cookies[key] = value;
  }
  return cookies;
}

function serializeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.created_at || user.createdAt,
  };
}

/* ------------------------------------------------------------------ */
/* Data access                                                         */
/* ------------------------------------------------------------------ */

function parseFeatures(raw) {
  try {
    const parsed = JSON.parse(raw || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function rowToProduct(row) {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    tagline: row.tagline,
    description: row.description,
    price: dollars(row.price_cents),
    rating: row.rating,
    reviews: row.reviews,
    stock: row.stock,
    badge: row.badge || null,
    image: row.image,
    features: parseFeatures(row.features),
  };
}

function listProducts() {
  return db.prepare('SELECT * FROM products ORDER BY rowid').all().map(rowToProduct);
}

function findProduct(id) {
  const row = db.prepare('SELECT * FROM products WHERE id = ?').get(String(id));
  return row ? rowToProduct(row) : null;
}

function findProductRow(id) {
  return db.prepare('SELECT * FROM products WHERE id = ?').get(String(id));
}

function serializeOrder(row) {
  const itemRows = db
    .prepare('SELECT * FROM order_items WHERE order_id = ? ORDER BY id')
    .all(row.id);

  return {
    id: row.id,
    createdAt: row.created_at,
    status: row.status,
    customer: {
      name: row.customer_name,
      email: row.customer_email,
      phone: row.customer_phone || '',
    },
    shipping: {
      address1: row.address1,
      address2: row.address2 || '',
      city: row.city,
      state: row.state,
      postal: row.postal,
      country: row.country,
    },
    items: itemRows.map((item) => ({
      id: item.product_id,
      name: item.name,
      image: item.image,
      price: dollars(item.unit_price_cents),
      qty: item.qty,
      lineTotal: dollars(item.line_total_cents),
    })),
    totals: {
      subtotal: dollars(row.subtotal_cents),
      shipping: dollars(row.shipping_cents),
      tax: dollars(row.tax_cents),
      total: dollars(row.total_cents),
    },
    payment: {
      brand: row.card_brand,
      last4: row.card_last4,
    },
  };
}

function newOrderId() {
  const year = new Date().getFullYear();
  for (let attempt = 0; attempt < 25; attempt += 1) {
    const id = `NV-${year}-${crypto.randomInt(1000, 10000)}`;
    if (!db.prepare('SELECT 1 FROM orders WHERE id = ?').get(id)) return id;
  }
  return `NV-${year}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

/* ------------------------------------------------------------------ */
/* Database setup                                                      */
/* ------------------------------------------------------------------ */

function seedProducts() {
  const count = db.prepare('SELECT COUNT(*) AS total FROM products').get().total;
  if (Number(count) > 0) return;

  const seed = JSON.parse(fs.readFileSync(PRODUCTS_SEED_FILE, 'utf8'));
  const insert = db.prepare(`
    INSERT INTO products
      (id, name, category, tagline, description, price_cents, rating, reviews, stock, badge, image, features, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  db.exec('BEGIN IMMEDIATE');
  try {
    for (const product of seed) {
      insert.run(
        product.id,
        product.name,
        product.category,
        product.tagline,
        product.description,
        cents(product.price),
        product.rating,
        product.reviews,
        product.stock,
        product.badge || null,
        product.image,
        JSON.stringify(product.features || []),
        nowIso()
      );
    }
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

async function seedDemoUser() {
  const email = 'demo@nova.store';
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) return;

  const passwordHash = await hashPassword('demo1234');
  db.prepare(
    'INSERT INTO users (name, email, password_hash, created_at) VALUES (?, ?, ?, ?)'
  ).run('Demo Shopper', email, passwordHash, nowIso());
}

async function initDatabase() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  db = new DatabaseSync(DB_FILE);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL COLLATE NOCASE UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      tagline TEXT NOT NULL,
      description TEXT NOT NULL,
      price_cents INTEGER NOT NULL,
      rating REAL NOT NULL DEFAULT 0,
      reviews INTEGER NOT NULL DEFAULT 0,
      stock INTEGER NOT NULL DEFAULT 0,
      badge TEXT,
      image TEXT NOT NULL,
      features TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL,
      expires_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id),
      status TEXT NOT NULL DEFAULT 'confirmed',
      customer_name TEXT NOT NULL,
      customer_email TEXT NOT NULL,
      customer_phone TEXT,
      address1 TEXT NOT NULL,
      address2 TEXT,
      city TEXT NOT NULL,
      state TEXT NOT NULL,
      postal TEXT NOT NULL,
      country TEXT NOT NULL,
      subtotal_cents INTEGER NOT NULL,
      shipping_cents INTEGER NOT NULL,
      tax_cents INTEGER NOT NULL,
      total_cents INTEGER NOT NULL,
      card_brand TEXT NOT NULL,
      card_last4 TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id TEXT NOT NULL,
      name TEXT NOT NULL,
      image TEXT NOT NULL,
      unit_price_cents INTEGER NOT NULL,
      qty INTEGER NOT NULL,
      line_total_cents INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
    CREATE INDEX IF NOT EXISTS idx_sessions_expiry ON sessions(expires_at);
  `);

  seedProducts();
  await seedDemoUser();

  db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(nowIso());
}

/* ------------------------------------------------------------------ */
/* Sessions                                                            */
/* ------------------------------------------------------------------ */

function createSession(userId, res) {
  const token = crypto.randomBytes(32).toString('base64url');
  const created = new Date();
  const expires = new Date(created.getTime() + SESSION_MS);

  db.prepare(
    'INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)'
  ).run(hashToken(token), userId, created.toISOString(), expires.toISOString());

  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: COOKIE_SECURE,
    maxAge: SESSION_MS,
    path: '/',
  });
}

app.use(express.json({ limit: '100kb' }));

app.use((req, res, next) => {
  req.user = null;
  const token = readCookies(req)[SESSION_COOKIE];
  if (!token) return next();

  const row = db
    .prepare(
      `SELECT s.token_hash, s.expires_at, u.id, u.name, u.email, u.created_at
       FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?`
    )
    .get(hashToken(token));

  if (!row) return next();

  if (new Date(row.expires_at).getTime() <= Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(row.token_hash);
    res.clearCookie(SESSION_COOKIE, { path: '/' });
    return next();
  }

  req.user = { id: row.id, name: row.name, email: row.email, created_at: row.created_at };
  req.sessionTokenHash = row.token_hash;
  return next();
});

/* ------------------------------------------------------------------ */
/* Auth API                                                            */
/* ------------------------------------------------------------------ */

app.post(
  '/api/auth/register',
  wrap(async (req, res) => {
    const body = req.body || {};
    const name = str(body.name);
    const email = str(body.email).toLowerCase();
    const password = String(body.password || '');

    const errors = {};
    if (name.length < 2) errors.name = 'Enter your full name.';
    if (name.length > 80) errors.name = 'Name is too long.';
    if (!EMAIL_RE.test(email) || email.length > 254) errors.email = 'Enter a valid email address.';
    if (password.length < 8) errors.password = 'Use at least 8 characters.';
    if (password.length > 200) errors.password = 'Password is too long.';

    if (Object.keys(errors).length) {
      return fail(res, 422, 'Please review the highlighted fields.', errors);
    }

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) {
      return fail(res, 409, 'An account with that email already exists.', {
        email: 'This email is already registered. Sign in instead.',
      });
    }

    const passwordHash = await hashPassword(password);
    let info;

    try {
      info = db
        .prepare('INSERT INTO users (name, email, password_hash, created_at) VALUES (?, ?, ?, ?)')
        .run(name, email, passwordHash, nowIso());
    } catch (error) {
      if (String(error.message).includes('UNIQUE')) {
        return fail(res, 409, 'An account with that email already exists.', {
          email: 'This email is already registered. Sign in instead.',
        });
      }
      throw error;
    }

    const userId = Number(info.lastInsertRowid);
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
    createSession(userId, res);
    res.status(201).json({ user: serializeUser(user) });
  })
);

app.post(
  '/api/auth/login',
  wrap(async (req, res) => {
    const body = req.body || {};
    const email = str(body.email).toLowerCase();
    const password = String(body.password || '');

    const errors = {};
    if (!EMAIL_RE.test(email)) errors.email = 'Enter a valid email address.';
    if (!password) errors.password = 'Enter your password.';

    if (Object.keys(errors).length) {
      return fail(res, 422, 'Please review the highlighted fields.', errors);
    }

    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    const valid = user ? await verifyPassword(password, user.password_hash) : false;

    if (!user || !valid) {
      return fail(res, 401, 'Email or password is incorrect.');
    }

    createSession(user.id, res);
    res.json({ user: serializeUser(user) });
  })
);

app.post('/api/auth/logout', (req, res) => {
  if (req.sessionTokenHash) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(req.sessionTokenHash);
  }
  res.clearCookie(SESSION_COOKIE, { path: '/' });
  res.json({ ok: true });
});

app.get('/api/auth/me', (req, res) => {
  res.json({ user: req.user ? serializeUser(req.user) : null });
});

/* ------------------------------------------------------------------ */
/* Catalog API                                                         */
/* ------------------------------------------------------------------ */

app.get('/api/health', (req, res) => {
  const products = db.prepare('SELECT COUNT(*) AS total FROM products').get().total;
  const users = db.prepare('SELECT COUNT(*) AS total FROM users').get().total;
  res.json({ status: 'ok', database: 'sqlite', products: Number(products), users: Number(users) });
});

app.get('/api/products', (req, res) => {
  const { search = '', category = '', sort = 'featured' } = req.query;
  const term = str(search).toLowerCase();
  const cat = str(category).toLowerCase();

  let result = listProducts().filter((product) => {
    const matchesCategory = !cat || product.category.toLowerCase() === cat;
    const haystack = `${product.name} ${product.category} ${product.tagline}`.toLowerCase();
    const matchesSearch = !term || haystack.includes(term);
    return matchesCategory && matchesSearch;
  });

  switch (str(sort)) {
    case 'price-asc':
      result.sort((a, b) => a.price - b.price);
      break;
    case 'price-desc':
      result.sort((a, b) => b.price - a.price);
      break;
    case 'rating':
      result.sort((a, b) => b.rating - a.rating);
      break;
    case 'name':
      result.sort((a, b) => a.name.localeCompare(b.name));
      break;
    default:
      break;
  }

  res.json({ products: result, count: result.length });
});

app.get('/api/categories', (req, res) => {
  const counts = new Map();
  for (const product of listProducts()) {
    counts.set(product.category, (counts.get(product.category) || 0) + 1);
  }
  res.json({
    categories: [...counts.entries()].map(([name, count]) => ({ name, count })),
  });
});

app.get('/api/products/:id', (req, res) => {
  const product = findProduct(req.params.id);
  if (!product) return fail(res, 404, 'Product not found.');
  res.json({ product });
});

/* ------------------------------------------------------------------ */
/* Orders API                                                          */
/* ------------------------------------------------------------------ */

app.post(
  '/api/orders',
  wrap(async (req, res) => {
    if (!req.user) {
      return fail(res, 401, 'Please sign in to place your order.');
    }

    const body = req.body || {};
    const rawItems = Array.isArray(body.items) ? body.items : [];
    const customer = body.customer || {};
    const shipping = body.shipping || {};
    const payment = body.payment || {};
    const errors = {};

    if (!rawItems.length) errors.items = 'Your cart is empty.';

    // Merge duplicate ids before checking stock.
    const requested = new Map();
    for (const raw of rawItems) {
      const id = str(raw && raw.id);
      const qty = Number(raw && raw.qty);
      if (!id || !Number.isInteger(qty) || qty < 1 || qty > 99) {
        errors.items = 'One or more cart items are invalid.';
        break;
      }
      requested.set(id, Math.min(99, (requested.get(id) || 0) + qty));
    }

    const cleanItems = [];
    if (!errors.items) {
      for (const [id, qty] of requested.entries()) {
        const product = findProductRow(id);
        if (!product) {
          errors.items = 'An item in your cart is no longer available.';
          break;
        }
        if (qty > product.stock) {
          errors.stock = `${product.name} only has ${product.stock} left in stock.`;
        }
        cleanItems.push({ product, qty });
      }
    }

    if (cleanItems.length > 20) errors.items = 'Too many different items in one order.';

    const name = str(customer.name);
    const email = str(customer.email);
    const phone = str(customer.phone);
    const address1 = str(shipping.address1);
    const address2 = str(shipping.address2);
    const city = str(shipping.city);
    const state = str(shipping.state);
    const postal = str(shipping.postal);
    const country = str(shipping.country);

    if (name.length < 2) errors.name = 'Enter your full name.';
    if (!EMAIL_RE.test(email)) errors.email = 'Enter a valid email address.';
    if (!address1) errors.address1 = 'Enter your street address.';
    if (!city) errors.city = 'Enter your city.';
    if (!state) errors.state = 'Enter your state or region.';
    if (!postal) errors.postal = 'Enter your postal code.';
    if (!country) errors.country = 'Select a country.';

    const cardNumber = str(payment.cardNumber).replace(/\s+/g, '');
    const expiry = str(payment.expiry);
    const cvc = str(payment.cvc);

    if (!/^\d{15,16}$/.test(cardNumber)) {
      errors.cardNumber = 'Enter a valid 15–16 digit card number.';
    }
    if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(expiry)) {
      errors.expiry = 'Use MM/YY format.';
    } else {
      const [month, year] = expiry.split('/').map(Number);
      if (new Date(2000 + year, month, 1) <= new Date()) {
        errors.expiry = 'This card has expired.';
      }
    }
    if (!/^\d{3,4}$/.test(cvc)) {
      errors.cvc = 'Enter the 3–4 digit security code.';
    }

    if (Object.keys(errors).length) {
      return fail(res, 422, 'Please review the highlighted fields.', errors);
    }

    const items = cleanItems.map(({ product, qty }) => ({
      product,
      qty,
      lineTotalCents: product.price_cents * qty,
    }));

    const subtotalCents = items.reduce((total, item) => total + item.lineTotalCents, 0);
    const shippingCents = subtotalCents >= FREE_SHIPPING_CENTS ? 0 : FLAT_SHIPPING_CENTS;
    const taxCents = Math.round(subtotalCents * TAX_RATE);
    const totalCents = subtotalCents + shippingCents + taxCents;

    const orderId = newOrderId();
    const createdAt = nowIso();
    const brand = CARD_BRANDS.find((entry) => entry.test(cardNumber));

    db.exec('BEGIN IMMEDIATE');
    try {
      for (const item of items) {
        const fresh = findProductRow(item.product.id);
        if (!fresh || item.qty > fresh.stock) {
          const stockError = new Error('Insufficient stock.');
          stockError.status = 409;
          stockError.details = {
            stock: `${item.product.name} only has ${fresh ? fresh.stock : 0} left in stock.`,
          };
          throw stockError;
        }
      }

      db.prepare(
        `INSERT INTO orders
          (id, user_id, status, customer_name, customer_email, customer_phone,
           address1, address2, city, state, postal, country,
           subtotal_cents, shipping_cents, tax_cents, total_cents,
           card_brand, card_last4, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        orderId,
        req.user.id,
        'confirmed',
        name,
        email,
        phone,
        address1,
        address2,
        city,
        state,
        postal,
        country,
        subtotalCents,
        shippingCents,
        taxCents,
        totalCents,
        brand ? brand.brand : 'Card',
        cardNumber.slice(-4),
        createdAt
      );

      const insertItem = db.prepare(
        `INSERT INTO order_items
          (order_id, product_id, name, image, unit_price_cents, qty, line_total_cents)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      );
      const updateStock = db.prepare('UPDATE products SET stock = stock - ? WHERE id = ?');

      for (const item of items) {
        insertItem.run(
          orderId,
          item.product.id,
          item.product.name,
          item.product.image,
          item.product.price_cents,
          item.qty,
          item.lineTotalCents
        );
        updateStock.run(item.qty, item.product.id);
      }

      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      if (error.status === 409) {
        return fail(res, 409, 'Some items are no longer available in the requested quantity.', error.details);
      }
      throw error;
    }

    const orderRow = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
    res.status(201).json({ order: serializeOrder(orderRow) });
  })
);

app.get('/api/orders', (req, res) => {
  if (!req.user) return fail(res, 401, 'Please sign in to view your orders.');

  const rows = db
    .prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC')
    .all(req.user.id);

  res.json({ orders: rows.map(serializeOrder) });
});

app.get('/api/orders/:id', (req, res) => {
  if (!req.user) return fail(res, 401, 'Please sign in to view this order.');

  const row = db.prepare('SELECT * FROM orders WHERE id = ?').get(str(req.params.id).toUpperCase());
  if (!row || row.user_id !== req.user.id) {
    return fail(res, 404, 'Order not found.');
  }
  res.json({ order: serializeOrder(row) });
});

app.use('/api', (req, res) => fail(res, 404, 'API route not found.'));

/* ------------------------------------------------------------------ */
/* Static storefront                                                   */
/* ------------------------------------------------------------------ */

app.use(
  express.static(path.join(ROOT, 'public'), {
    extensions: ['html'],
    setHeaders(res, filePath) {
      if (/\.html$/.test(filePath)) res.setHeader('Cache-Control', 'no-cache');
    },
  })
);

app.use((req, res) => {
  res.status(404).sendFile(path.join(ROOT, 'public', '404.html'));
});

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return fail(res, 400, 'Invalid JSON body.');
  }
  console.error(err);
  if (res.headersSent) return;
  return fail(res, 500, 'Unexpected server error.');
});

/* ------------------------------------------------------------------ */
/* Boot                                                                */
/* ------------------------------------------------------------------ */

initDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Nova store running at http://localhost:${PORT}`);
      console.log(`SQLite database: ${DB_FILE}`);
      console.log('Demo login: demo@nova.store / demo1234');
    });
  })
  .catch((error) => {
    console.error('Failed to start Nova:', error);
    process.exit(1);
  });

function shutdown() {
  try {
    db?.close();
  } catch {
    /* Ignore close errors during shutdown. */
  }
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
