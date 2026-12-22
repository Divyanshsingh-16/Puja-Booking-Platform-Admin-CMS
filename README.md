# Pandit Ji Puja Services Platform

A premium, bilingual (English / Hindi) website, puja booking engine, customer dashboard and admin CMS for a Trimbakeshwar-based Hindu Pandit Ji business.

> **Development status:** the full-stack application is implemented and tested. Real business identity, contact details, pricing, Muhurat dates, photographs and legal policies are **placeholders** until the client supplies verified information. Production integrations (email, WhatsApp, Cloudinary) are configurable but require real credentials.

---

## Highlights

**Public website (Next.js App Router)**
- Premium traditional Indian design system with light/dark themes and Devanagari typography.
- Fully bilingual routes (`/en/...`, `/hi/...`) with English fallback for missing translations.
- Home, About, Puja listing & detail, Muhurat calendar, 5-step booking, Gallery, Testimonials, Blog, FAQs, Temple guide, Contact and legal pages.
- SEO: localized metadata, canonical URLs, hreflang alternates, Open Graph, JSON-LD (breadcrumbs, articles), sitemap-friendly routes.

**Booking engine**
- No online payment collection: the website records booking enquiries and devotees contact Pandit Ji directly to arrange payment.
- Four-step booking flow (puja → date & slot → devotee details → review & submit).
- Capacity-safe reservations using atomic MongoDB updates (no double booking under concurrency).
- Guest or signed-in booking, unique booking IDs, status tracking by booking ID + phone.
- Booking is **never** auto-confirmed: it starts as `pending_verification` and is managed by staff.

**Customer account**
- My bookings, booking detail, cancellation/reschedule requests, profile and password change.

**Admin CMS (`/admin`, English & Hindi UI)**
- JWT + role/permission protected shell with refresh-token rotation.
- Dashboard with booking charts and recent activity.
- Booking management with status workflow, internal notes, reschedule approval, history timeline.
- CRUD modules for pujas, categories, Muhurat dates, time slots, blogs, gallery, FAQs, pages, menus, testimonials, enquiries and staff users.
- Booking reports, audit logs, settings and integration status, media uploads.

**Backend (Express + MongoDB)**
- REST API under `/api/v1`, Zod validation, consistent envelopes, centralized errors, rate limits, Helmet, CORS allow-list.
- RBAC enforced server-side for every protected action.
- Enquiry-based booking model: no online payment collection. Devotees contact Pandit Ji via WhatsApp/phone to arrange payment and details.
- Email / WhatsApp notification outbox that is marked `skipped` (never fake-sent) when credentials are absent.
- OpenAPI spec at `/api/v1/openapi.json` with Swagger UI at `/api/v1/docs`.

---

## Tech stack

| Layer | Technologies |
| --- | --- |
| Frontend | Next.js 15 (App Router), React 19, TypeScript strict, Tailwind CSS, Radix/shadcn-style UI, Lucide, React Hook Form + Zod, TanStack Query, next-intl, next-themes |
| Backend | Node.js, Express 4, TypeScript, Mongoose 8, Zod, JWT, bcryptjs, Helmet, express-rate-limit |
| Database | MongoDB |
| Integrations | Resend/SMTP, WhatsApp Business Platform, Cloudinary |
| Testing | Vitest, React Testing Library, Supertest, Playwright |

---

## Repository layout

```
.
├── frontend/                  # Next.js public website + admin panel
│   ├── messages/              # en.json / hi.json UI translations
│   ├── e2e/                   # Playwright end-to-end specs
│   └── src/
│       ├── app/               # (site)/[locale]/... and (admin)/admin/...
│       ├── components/        # ui, public, booking, admin, account, auth, common
│       ├── config/            # business placeholders, navigation fallbacks
│       ├── i18n/              # next-intl routing
│       ├── lib/               # API client, auth context, helpers
│       └── types/             # API response types
├── backend/                   # Express API
│   ├── src/
│   │   ├── config/ controllers/ docs/ integrations/ jobs/ middleware/
│   │   ├── models/ routes/ services/ utils/ validators/
│   │   ├── app.ts  server.ts  seed.ts
│   └── tests/                 # Vitest + Supertest suites
├── shared/                    # Shared types, permission matrix, pure helpers
├── docs/                      # Architecture, API, deployment, admin & testing guides
├── .env.example
└── package.json               # npm workspaces
```

---

## Quick start

**Prerequisites:** Node.js ≥ 20, npm ≥ 10, MongoDB 6+ running locally (or an Atlas URI).

```bash
# 1. Install workspace dependencies
npm install

# 2. Configure the backend environment
cp .env.example backend/.env
#    Edit backend/.env: MongoDB URI, JWT secrets, admin seed credentials.
#    Generate secrets: openssl rand -hex 32

# 3. Configure the frontend environment
cat > frontend/.env.local <<'EOF'
NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1
NEXT_PUBLIC_SITE_URL=http://localhost:3000
EOF

# 4. Build the shared workspace package
npm run build:shared

# 5. Seed roles, the first admin, categories, sample pujas, menus and legal placeholders
npm run seed

# 6. Start both apps
npm run dev
```

| Service | URL |
| --- | --- |
| Public website | http://localhost:3000/en (Hindi: `/hi`) |
| Admin panel | http://localhost:3000/admin (no real credentials are committed) |
| API | http://localhost:4000/api/v1 |
| Swagger UI | http://localhost:4000/api/v1/docs |

> If port 4000 is taken, set `PORT` in `backend/.env` and update `NEXT_PUBLIC_API_URL` accordingly.

### Useful scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Run API + web together |
| `npm run dev:backend` / `npm run dev:frontend` | Run one app |
| `npm run build` | Build shared, backend and frontend for production |
| `npm run typecheck` | TypeScript checks for all workspaces |
| `npm run lint` | ESLint for backend and frontend |
| `npm test` | Backend + frontend unit/integration tests |
| `npm run test:e2e` | Playwright end-to-end tests |
| `npm run seed` | Idempotent development seed |

---

## Documentation

- [Project architecture](docs/PROJECT_ARCHITECTURE.md)
- [Database schema](docs/DATABASE_SCHEMA.md)
- [API documentation](docs/API_DOCUMENTATION.md)
- [Environment setup](docs/ENVIRONMENT_SETUP.md)
- [Deployment guide](docs/DEPLOYMENT_GUIDE.md)
- [Admin user guide](docs/ADMIN_USER_GUIDE.md)
- [Testing guide](docs/TESTING_GUIDE.md)
- [Development progress](docs/DEVELOPMENT_PROGRESS.md)

---

## What is intentionally not real (yet)

- **Pandit Ji's identity, qualifications, temple affiliation, phone, WhatsApp, email and address** - placeholders until supplied by the client.
- **Muhurat / Panchang dates** - never generated. An admin enters verified values; the seeded database contains no religious dates.
- **Puja prices** - seeded pujas are "price on request"; no prices are invented.
- **Testimonials and gallery media** - none are fabricated. Sections show empty states until real content is added.
- **Hindi UI copy** - authored for this build and should be reviewed by a native speaker before launch. CMS content is never machine-translated automatically.
- **Legal policies** - placeholder text that must be reviewed by the business owner/legal counsel.
- **Email/WhatsApp delivery** - only claimed when credentials are configured and tested.

No astrology service in this repository provides guaranteed religious, spiritual, legal or medical outcomes.
