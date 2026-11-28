# Nova

A small, complete e-commerce storefront built with **Express**, **SQLite**, and **vanilla JavaScript** — no frontend framework and no build step.

![Node](https://img.shields.io/badge/node-%E2%89%A522.5-339933) ![Express](https://img.shields.io/badge/express-4.x-000000) ![SQLite](https://img.shields.io/badge/database-SQLite-003B57)

## Features

- **Catalog** — 12 seeded products, category filters, live search, and sorting (featured, price, rating, name).
- **Product pages** — full details, stock status, quantity picker, and related products.
- **Cart** — persisted in `localStorage`; quantity controls, remove, free-shipping progress, and live totals (8% tax, free shipping over $75, otherwise $6.99).
- **Accounts** — registration and login with scrypt-hashed passwords and HttpOnly session cookies.
- **Checkout** — shipping and demo payment form with client + server validation; orders are re-priced and stock is checked inside a transaction.
- **Order history** — authenticated account dashboard listing past orders and printable receipts.
- **Responsive UI** — modern light design, mobile navigation, loading skeletons, empty states, toasts, and keyboard-friendly controls.

## Quick start

Requires **Node.js 22.5 or newer** (uses the built-in `node:sqlite` module).

```bash
npm install
npm start
```

Open <http://localhost:3000>.

### Demo account

| Email | Password |
| --- | --- |
| `demo@nova.store` | `demo1234` |

Payments are simulated — use any 15–16 digit card number (e.g. `4242 4242 4242 4242`), any future `MM/YY` expiry, and any 3–4 digit CVC. Only the card brand and last four digits are stored.

## Scripts

```bash
npm start   # start the server on :3000
npm run dev # start with --watch for automatic restarts
```

Set `PORT` to use a different port and `COOKIE_SECURE=true` when serving over HTTPS.

## Project structure

```
.
├── server.js               # Express app: API, auth, orders, SQLite setup
├── data/
│   ├── products.json       # seed catalog (loaded once on first boot)
│   └── nova.db             # SQLite database (created automatically)
└── public/
    ├── index.html          # home / catalog
    ├── product.html        # product detail
    ├── cart.html           # shopping cart
    ├── checkout.html       # shipping + payment
    ├── confirmation.html   # order receipt
    ├── login.html
    ├── register.html
    ├── account.html        # profile + order history
    ├── 404.html
    ├── css/styles.css      # design system and responsive layout
    ├── js/                 # ES modules (one per page + shared helpers)
    └── assets/             # favicon and local SVG product art
```

## Database

SQLite is opened through Node's built-in `node:sqlite` driver and stored at `data/nova.db` (WAL mode, foreign keys on). Tables are created on boot and products are seeded once from `data/products.json`.

| Table | Purpose |
| --- | --- |
| `users` | `id`, `name`, unique case-insensitive `email`, scrypt `password_hash`, `created_at` |
| `products` | Catalog with `price_cents`, stock, rating, badge, and JSON `features` |
| `sessions` | SHA-256 hashes of session tokens, owner, creation and expiry times |
| `orders` | Order ref, owner, status, customer/shipping snapshot, money totals, card brand + last 4 |
| `order_items` | Per-order product snapshots: name, image, unit price, quantity, line total |

Money is stored as integer cents. Orders snapshot their line items so later catalog changes never alter historical receipts.

### Reset the database

Stop the server, delete the database files, and start again:

```bash
# Windows PowerShell
Remove-Item data\nova.db, data\nova.db-wal, data\nova.db-shm -ErrorAction SilentlyContinue
npm start
```

On first boot the schema is recreated, the 12 products are re-seeded, and the demo account is recreated.

## API

All request and response bodies are JSON. Authentication uses the `nova_session` cookie.

### Auth

| Method | Path | Description |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Create an account and start a session. Body: `{ name, email, password }` |
| `POST` | `/api/auth/login` | Sign in. Body: `{ email, password }` |
| `POST` | `/api/auth/logout` | Destroy the current session |
| `GET` | `/api/auth/me` | Current user, or `{ "user": null }` |

### Catalog

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Health check with product/user counts |
| `GET` | `/api/products` | List products. Query: `search`, `category`, `sort` (`featured`, `price-asc`, `price-desc`, `rating`, `name`) |
| `GET` | `/api/products/:id` | Single product |
| `GET` | `/api/categories` | Categories with product counts |

### Orders (authentication required)

| Method | Path | Description |
| --- | --- | --- |
| `POST` | `/api/orders` | Place an order. Body: `{ items: [{ id, qty }], customer, shipping, payment }` |
| `GET` | `/api/orders` | Current user's orders, newest first |
| `GET` | `/api/orders/:id` | One of the current user's orders |

Order placement validates every field, re-reads products from the database, merges duplicate line items, verifies stock, computes subtotal/shipping/tax/total server-side, then inserts the order and decrements stock inside a single transaction. Client-supplied prices are ignored.

## Security notes

- Passwords hashed with **scrypt** (random 16-byte salt, 64-byte derived key) and compared with `timingSafeEqual`.
- Session tokens are 32 random bytes; only their SHA-256 hash is stored. Cookies are `HttpOnly`, `SameSite=Lax`, and optionally `Secure`.
- Sessions expire after 30 days and expired rows are pruned on boot.
- Static and API responses never expose password hashes or session tokens.
- Orders are scoped to the signed-in user; guests receive `401`.
- All rendered user/product data is HTML-escaped before insertion into the DOM.
- This is a demo store: do **not** use real card details. There is no real payment processor.

## License

MIT — use it however you like.
