# Environment Setup

## Prerequisites

| Requirement | Version | Notes |
| --- | --- | --- |
| Node.js | ≥ 20 (tested on 24) | `node --version` |
| npm | ≥ 10 (tested on 12) | npm workspaces |
| MongoDB | 6+ | Local `mongod` or MongoDB Atlas |
| Git | any recent | |

Optional for full functionality: Razorpay test account, Resend account or SMTP server, Meta WhatsApp Business account, Cloudinary account.

## 1. Install dependencies

```bash
git clone <repository-url>
cd Panditg
npm install
```

This installs all three workspaces. npm 12 may block install scripts for native packages (`esbuild`, `sharp`). If so:

```bash
npm install-scripts approve esbuild sharp
```

## 2. Backend environment

```bash
cp .env.example backend/.env
```

Edit `backend/.env`. Generate strong JWT secrets:

```bash
openssl rand -hex 32
```

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `NODE_ENV` | no | `development` | `development` / `test` / `production` |
| `PORT` | no | `4000` | API port (change if occupied) |
| `MONGODB_URI` | yes | local | MongoDB connection string |
| `FRONTEND_URL` | no | `http://localhost:3000` | Used in password-reset links |
| `JWT_ACCESS_SECRET` | yes | dev fallback | Access token signing (32+ random bytes) |
| `JWT_REFRESH_SECRET` | yes | dev fallback | Refresh token signing |
| `JWT_ACCESS_EXPIRES_IN` | no | `15m` | |
| `JWT_REFRESH_EXPIRES_IN` | no | `7d` | |
| `CORS_ORIGINS` | no | `http://localhost:3000` | Comma-separated allow-list |
| `RATE_LIMIT_WINDOW_MS` / `RATE_LIMIT_MAX` | no | `60000` / `120` | Global limiter |
| `LOG_LEVEL` | no | `info` | `debug`…`silent` |
| `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` | for seed | placeholders | First super admin (change before seeding) |
| `RAZORPAY_KEY_ID` / `_KEY_SECRET` / `_WEBHOOK_SECRET` | no | empty | Payments stay disabled when empty |
| `RESEND_API_KEY` or `SMTP_*`, `EMAIL_FROM` | no | empty | Email delivery |
| `WHATSAPP_ACCESS_TOKEN` / `_PHONE_NUMBER_ID` / `_VERIFY_TOKEN` | no | empty | WhatsApp delivery |
| `CLOUDINARY_*` | no | empty | Media storage (required in production) |

> The backend validates environment variables at boot with Zod. Invalid values fail fast with the offending key names (never the values).

## 3. Frontend environment

Create `frontend/.env.local`:

```bash
NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1
NEXT_PUBLIC_SITE_URL=http://localhost:3000
# Optional fallbacks used when the CMS settings are empty:
NEXT_PUBLIC_WHATSAPP_NUMBER=
NEXT_PUBLIC_CONTACT_PHONE=
NEXT_PUBLIC_CONTACT_EMAIL=
```

If the API runs on another port (for example 4100 because 4000 is occupied), update `NEXT_PUBLIC_API_URL` and the backend `PORT` together.

## 4. Database

**Local MongoDB**

```bash
# macOS (Homebrew)
brew services start mongodb-community
# or run in the foreground
mongod --dbpath /path/to/data
```

Default URI: `mongodb://127.0.0.1:27017/pandit_platform`

**MongoDB Atlas:** create a cluster, a database user and copy the connection string into `MONGODB_URI`. Whitelist your IP.

No migrations are required - Mongoose creates collections and indexes on first use.

## 5. Build shared package & seed

```bash
npm run build:shared
npm run seed
```

The seed is idempotent and creates:
- the five staff roles and permission catalogue,
- the first super admin from `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`,
- puja categories and eight clearly-labelled sample pujas (price on request, no invented prices),
- header/footer/legal menus,
- placeholder legal pages.

It deliberately creates **no Muhurat dates, testimonials, gallery items or payments**.

## 6. Run

```bash
npm run dev            # API + website together
# or separately
npm run dev:backend
npm run dev:frontend
```

- Website: http://localhost:3000/en
- Admin: http://localhost:3000/admin
- API health: http://localhost:4000/health
- Swagger: http://localhost:4000/api/v1/docs

Sign in to the admin with the seeded admin email/password.

## 7. Verify

```bash
npm run typecheck
npm run lint
npm test
```

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| `EADDRINUSE` on 4000 | Another process owns the port. Set `PORT=4100` and update `NEXT_PUBLIC_API_URL`. |
| Frontend can't reach API / CORS error | Ensure `CORS_ORIGINS` includes the exact frontend origin (scheme + host + port) and the API URL is correct. |
| `Cannot find module '@pandit/shared'` | Run `npm run build:shared` (and after changing shared code). |
| MongoDB connection error | Check `mongod` is running or Atlas IP allow-list/credentials. |
| Admin login says invalid credentials | Did you change `SEED_ADMIN_*` after seeding? Create a new admin or reset via the seed/API. |
| Refresh cookie not stored | Cookies require the API origin; `sameSite=lax` works for localhost ports. For cross-site production domains use HTTPS and adjust cookie settings. |
| Google fonts fail at build | The build needs network access to Google Fonts, or configure a font cache/proxy. |
| `next build` corrupts a running dev server | Stop the dev server before building (they share `.next`). |
