# RYDORA

A production-style ride-hailing platform with live fare negotiation, driver wallets and a full admin control room. Built with Next.js App Router, MongoDB, Socket.IO and a PWA layer.

RYDORA is a complete, working product — not a static landing page. Every button is wired to a real API, and all financial operations are persisted in MongoDB with an auditable ledger.

---

## Highlights

| Area | What it does |
| --- | --- |
| Passengers | Register/login, geolocation, pickup & destination search, route + distance, suggested fare, custom offer, nearby drivers, driver selection, live tracking, in-ride chat, cancellation, ratings, history, notifications |
| Drivers | Register/login, profile & vehicle, document upload, admin verification, online/offline presence, live location, realtime requests, accept / counteroffer, ride lifecycle updates, earnings, wallet, top-ups, commission debt, history |
| Admin | Dashboard metrics, passenger & driver management, document verification queue, ride oversight, wallet control, manual top-up review, full ledger, commission reports, contact inbox, platform settings |
| Wallet | No registration or monthly fee. 10% commission per completed ride, manual top-up requests approved by an admin, atomic credits, duplicate-approval protection, pending commission debt and configurable ride restrictions |
| PWA | Manifest, generated icons, service worker with offline fallback, install prompt. Private data and auth tokens are never cached |

---

## Tech stack

- **Next.js 16** (App Router, Route Handlers, Turbopack)
- **React 19** with **JavaScript only** (no TypeScript)
- **Tailwind CSS v4** — Black + Gold design system
- **Node.js** custom server (`server.js`) hosting Next and **Socket.IO** on one HTTP server
- **MongoDB** with **Mongoose** (local or Atlas)
- **JWT** (`jose`) + **bcryptjs**
- **Leaflet / react-leaflet** with CARTO dark tiles, OpenStreetMap Nominatim geocoding and OSRM routing
- **Cloudinary** (optional) with a local private storage fallback
- **zod** validation, rate limiting, role-based access control

---

## Quick start

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env.local   # then edit values

# 3. Start MongoDB (local) or use an Atlas URI in .env.local
#    mongodb://127.0.0.1:27017/rydora

# 4. Seed demo accounts and history (optional)
npm run seed

# 5. Run the app (Next + Socket.IO)
npm run dev
```

Open http://localhost:3000.

### Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@rydora.app` | `Rydora@2026` |
| Passenger | `ayesha@demo.rydora.app` | `Demo@1234` |
| Driver (approved, online) | `usman@demo.rydora.app` | `Driver@1234` |
| Driver (approved) | `farhan@demo.rydora.app` | `Driver@1234` |
| Driver (pending review) | `sana@demo.rydora.app` | `Driver@1234` |

The administrator is created automatically on first boot from `ADMIN_EMAIL` / `ADMIN_PASSWORD`.

---

## Environment variables

```env
MONGODB_URI=mongodb://127.0.0.1:27017/rydora
JWT_SECRET=<long random string>
NEXT_PUBLIC_APP_URL=http://localhost:3000
ADMIN_NAME=RYDORA Administrator
ADMIN_EMAIL=admin@rydora.app
ADMIN_PASSWORD=change-this-password
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
NEXT_PUBLIC_ENABLE_SW=true
```

- **MongoDB Atlas** in production: replace `MONGODB_URI` with your `mongodb+srv://` string.
- **JWT_SECRET** must be a long random value. Generate one with
  `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`.
- **Cloudinary** is optional. When the keys are blank, uploads are stored locally; driver documents are served through an authenticated route.

---

## Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Start Next + Socket.IO in development |
| `npm run dev:next` | Start plain `next dev` (no Socket.IO) |
| `npm run build` | Production build |
| `npm start` | Start the production server (`node server.js --production`) |
| `npm run lint` | ESLint |
| `npm run seed` | Seed the base demo dataset |
| `npm run seed:demo` | Seed a larger dataset for charts and reports |
| `npm run icons` | Regenerate PWA icons |

Seed options:

```bash
node scripts/seed.js --reset         # rebuild demo data only
node scripts/seed.js --demo --reset  # larger dataset, rebuilt
```

The seed script only touches records it created (emails ending in `@demo.rydora.app`, ride numbers starting with `RYD-DEMO-`). Real accounts, the admin user and platform settings are never deleted.

---

## Project structure

```
server.js                     Next + Socket.IO custom server
src/
  app/
    (site)/                   Public site: home, about, how-it-works, contact, auth
    app/                      Passenger panel + ride tracking
    driver/                   Driver auth + panel
    admin/                    Admin login + control room
    api/                      Route Handlers (auth, rides, driver, admin, geo, upload…)
  components/
    ui/                       Design-system primitives
    maps/                     Leaflet map, location picker, ride map
    panel/                    Shared panel shell, nav, chat, notifications
    passenger/ driver/ admin/ Feature components
  hooks/                      useResource, useSocket, useGeolocation, useCountdown
  lib/
    models/                   Mongoose models
    rides.js wallet.js        Ride lifecycle and financial engine
    auth.js session.js        JWT sessions and RBAC
    fare.js settings.js       Fare engine and platform settings
    serializers.js            API response shapes
  proxy.js                    Route protection (Next middleware successor)
public/
  sw.js manifest icons        PWA assets
scripts/
  seed.js                     Demo data seeder
  api-e2e.mjs                 API end-to-end test suite
```

---

## Domain model

`User`, `Driver`, `Admin`, `Vehicle`, `Ride`, `RideOffer`, `Wallet`, `WalletTransaction`, `WalletTopUpRequest`, `CommissionTransaction`, `Notification`, `Review`, `PlatformSettings`, `ContactMessage`.

### Ride lifecycle

```
searching → accepted → arriving → arrived → in_progress → completed
          ↘ cancelled / expired
```

Drivers can accept at the offered fare or send a counteroffer. The passenger selects one offer; all other pending offers are rejected automatically.

### Money flow

1. A ride completes and the agreed fare is snapshotted.
2. Commission (`commissionPercent`, default **10%**) is computed and stored on the ride and in `CommissionTransaction`.
3. The commission is debited from the driver wallet.
4. If the balance is insufficient, the shortfall becomes `pendingCommission` debt, which can block new rides based on `maxPendingCommission`.
5. Drivers top up manually: they transfer to a configured account, submit a reference and optional proof, and an admin approves or rejects the request.
6. Approval credits the wallet atomically and writes an idempotent ledger entry — approving twice can never double-credit.

---

## Security

- bcrypt password hashing, JWT sessions in HTTP-only cookies
- Separate cookies per role: `rydora_user`, `rydora_driver`, `rydora_admin`
- Role-based route protection in `src/proxy.js` and server-side `require*` guards
- zod schema validation on every write endpoint
- In-memory rate limiting on auth and sensitive routes
- Private driver documents served only through authenticated `/api/files/[name]`
- Upload size/type limits
- Atomic wallet updates with idempotency keys
- No admin credentials or secrets exposed to the client

---

## PWA

- `src/app/manifest.js` and `public/sw.js`
- Generated icons in `public/icons/`
- Install prompt handled by `PwaProvider`
- Offline fallback page at `/offline`
- The service worker never caches API responses, tokens or private documents

Service worker registration requires **HTTPS** in production (localhost is exempt).

---

## API overview

All endpoints live under `/api`.

| Group | Endpoints |
| --- | --- |
| Auth | `POST /auth/register/user`, `POST /auth/register/driver`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me` |
| Passenger | `/users/me`, `/users/me/stats`, `/users/me/password`, `/drivers/nearby`, `/rides*`, `/notifications` |
| Driver | `/driver/me`, `/driver/availability`, `/driver/requests`, `/driver/active-ride`, `/driver/rides`, `/driver/earnings`, `/driver/wallet*`, `/driver/documents`, `/driver/profile`, `/driver/password` |
| Ride | `POST /rides`, `GET /rides/[id]`, `POST /rides/[id]/offers`, `/select`, `/status`, `/cancel`, `/messages`, `/rate` |
| Admin | `/admin/stats`, `/admin/users*`, `/admin/drivers*`, `/admin/rides*`, `/admin/wallet*`, `/admin/commissions`, `/admin/settings`, `/admin/activity`, `/admin/contacts*` |
| Geo | `/geo/search`, `/geo/reverse`, `/geo/route` |
| Files | `POST /upload`, `GET /files/[name]` |

Run the API suite against a running server:

```bash
node scripts/api-e2e.mjs
```

---

## Deployment

1. Set production values in `.env.local` (or your host's environment).
2. Point `MONGODB_URI` at MongoDB Atlas.
3. Run `npm run build`.
4. Start with `npm start` behind a reverse proxy with **HTTPS**.
5. Ensure your host supports a long-running Node server (Socket.IO needs a persistent process, not serverless functions).

If you deploy behind Nginx, proxy both HTTP and WebSocket traffic to the Node port and keep `NEXT_PUBLIC_APP_URL` in sync with the public URL.
