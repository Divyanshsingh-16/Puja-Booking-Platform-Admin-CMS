# Project Architecture

## 1. Overview

The platform is a three-workspace monorepo:

| Workspace | Package | Responsibility |
| --- | --- | --- |
| `frontend/` | `@pandit/frontend` | Next.js App Router: bilingual public site, booking wizard, customer account, English admin console |
| `backend/` | `@pandit/backend` | Express REST API, MongoDB persistence, auth/RBAC, booking engine, payments, notifications |
| `shared/` | `@pandit/shared` | Types, permission matrix, bilingual helpers, booking status constants shared by both apps |

`shared` compiles to `dist/` with TypeScript and is consumed as a workspace dependency. Root scripts build it before the apps.

```
Browser ──► Next.js (3000) ──► Express API (4000) ──► MongoDB
                 │                    │
                 └── Razorpay Checkout ┘──► Razorpay webhooks
                                          └──► Resend/SMTP, WhatsApp, Cloudinary
```

## 2. Frontend architecture

### Route groups

`frontend/src/app/` uses two independent root layouts:

```
(site)/[locale]/...    # public website + customer account, localized (en, hi)
(admin)/admin/...      # admin console (EN/HI via cookie), /admin prefix
```

Each route group owns its `<html>`/`<body>` layout. The admin area is deliberately outside `[locale]` so `/admin` stays stable and is excluded from the localization middleware. The admin reads the shared `NEXT_LOCALE` cookie in its root layout and provides English/Hindi messages from `messages/admin-{en,hi}.json`; the language switcher writes the cookie and refreshes the server layout, so no admin URLs change.

### Rendering strategy

- Public content pages are **server components** and fetch public API data with `serverApi()` / `serverApiList()` (`next: { revalidate: 60 }`). They render SEO metadata with `generateMetadata`.
- Interactive experiences (booking wizard, calendar, gallery lightbox, forms, account, admin) are **client components** that call the API through the typed `api` client.
- Static content is pre-rendered where possible; pages with `searchParams` are rendered on demand.
- When the API is unreachable, server pages render graceful error/empty states instead of crashing.

### Internationalization

- `next-intl` with `localePrefix: 'always'` (`/en`, `/hi`).
- `src/i18n/routing.ts`, `request.ts`, `navigation.ts`; middleware excludes `/admin`, `/api`, `_next` and static files.
- UI strings live in `frontend/messages/en.json` and `hi.json`.
- CMS content is bilingual (`{ en, hi }`). The shared `pickTranslation()` falls back to English when a Hindi value is missing; the UI never auto-translates at runtime.
- Hindi typography switches to Tiro Devanagari Hindi (headings) and Noto Sans Devanagari (body) via `[lang="hi"]` rules.

### Theming and design system

- Semantic CSS variables in `src/app/globals.css` for light ("ivory temple") and dark ("temple night") palettes; Tailwind consumes them (`hsl(var(--primary))`).
- `next-themes` with `attribute="class"`, system support and no-flash script.
- shadcn-style primitives in `components/ui` built on Radix; decorative classes (`temple-frame`, `mandala-bg`, `gold-rule`) live in the global stylesheet.

### API access and auth state

- `src/lib/api.ts`: typed fetch wrapper, bearer token, one transparent refresh retry, structured `ApiClientError`.
- Access token is kept in memory + `localStorage`; the refresh token is an httpOnly cookie managed by the API. `AuthProvider` (`lib/auth-context.tsx`) exposes `user`, `login`, `register`, `logout`, `reload`.
- The admin shell is a client guard for UX only - authorization is always enforced by the API.

## 3. Backend architecture

### Layers

```
routes/        HTTP wiring, middleware chains
middleware/    auth, RBAC, validation, rate limits, error handling
validators/    Zod request schemas (body/query/params)
controllers/   request/response orchestration
services/      business rules (pricing, availability, booking, payments, notifications)
models/        Mongoose schemas, indexes, soft deletion
integrations/  Razorpay, email, WhatsApp, Cloudinary
jobs/          reminder scheduler
utils/         ApiError, async handler, envelopes, audit, slug, generic CRUD
```

### Application bootstrap

`app.ts` builds the Express app in this order:

1. `helmet`, CORS allow-list, compression, cookie parser.
2. **Raw-body Razorpay webhook** (`/api/v1/payments/webhook`) mounted *before* JSON parsing.
3. JSON/urlencoded parsers, request logging (unless tests).
4. Static `/uploads` (development media only).
5. `/health` and `/api/v1` router with a global rate limiter.
6. 404 handler and the centralized error handler.

`server.ts` connects MongoDB, starts HTTP, starts the reminder job and handles graceful shutdown.

### Response contract

```jsonc
// success
{ "success": true, "data": { }, "meta": { "page": 1, "limit": 12, "total": 8, "totalPages": 1 }, "message": "…" }
// failure
{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "Validation failed", "details": [] } }
```

Known errors (Mongoose validation/cast/duplicate key, Zod, JWT) are mapped to safe messages. Stack traces appear only outside production; secrets are never included.

## 4. Booking and capacity design

### Why atomic counters

MongoDB transactions require a replica set. The platform must also run against a standalone MongoDB, so capacity is enforced with conditional atomic updates:

```ts
// reserve one time-slot seat only if capacity remains
TimeSlot.findOneAndUpdate(
  { _id: slotId, muhuratDate, isActive: true, $expr: { $lt: ['$bookedCount', '$capacity'] } },
  { $inc: { bookedCount: 1 } },
);
// then reserve one day seat; if the day is full, roll the slot back
MuhuratDate.findOneAndUpdate(
  { _id: dateId, isPublished: true, isBlocked: false, $expr: { $lt: ['$bookedCount', '$capacity'] } },
  { $inc: { bookedCount: 1 } },
);
```

If booking creation fails afterwards, both counters are decremented. Two simultaneous requests for the last seat can never both succeed (covered by an automated test).

### Booking lifecycle

```
new ─► pending_verification ─► confirmed ─► completed
 │            │                   │
 │            ├─► rejected        ├─► cancelled ─► refund_pending ─► refunded
 └─► pending_payment ─► confirmed └─► reschedule_requested ─► confirmed
```

- A booking is **never** confirmed automatically.
- `confirmed` requires the required advance payment **when the payment gateway is configured**. If the gateway is disabled, an admin can confirm manually (cash/UPI at the temple) - documented in the admin guide.
- Capacity is released exactly once when a capacity-holding booking moves to a terminal status (`capacityReleased` flag).
- Reschedule approval reserves the new slot/date first, then releases the old one.

## 5. Payments

1. `create-order` validates booking ownership, computes the outstanding amount server-side and creates a Razorpay order + `Payment` row.
2. Checkout returns a signature; `verify` recomputes `HMAC-SHA256(order_id|payment_id)` server-side. A successful verify is claimed atomically (`status: paid`) before the booking is updated - double submissions are no-ops.
3. Webhooks are verified against the **raw** body and recorded in a `WebhookEvent` ledger with a unique `(provider, eventId)` index. Replays are acknowledged as duplicates and never double-apply payments.
4. Refunds require an approved `Refund` record and a configured gateway; the provider response ID is stored. Nothing is marked refunded without a provider reference (except admin-rejected requests).
5. No card data ever reaches this application.

When Razorpay credentials are absent the API returns `503 PAYMENTS_DISABLED`; the booking flow continues as a payment-pending request.

## 6. Notifications

`Notification` is an outbox for email / WhatsApp / in-app messages. Templates are bilingual and stored per event. Delivery results are recorded honestly:

- `sent` only when the provider accepted the message (provider message ID stored).
- `skipped` when credentials are not configured.
- `failed` on provider errors.

Bookings never fail because a notification failed. A reminder job sends one reminder per confirmed booking the day before (deduplicated via `BookingHistory`).

## 7. Authentication, authorization and security

- **Passwords:** bcryptjs, cost 12. Login errors do not reveal whether the email exists.
- **Tokens:** short-lived JWT access token (15m default) + rotating refresh token (7d). Only a SHA-256 hash of the refresh token is stored; reuse of an old token is rejected. Logout and password changes revoke it.
- **RBAC:** five staff roles in `shared` (`super_admin`, `booking_manager`, `content_manager`, `calendar_manager`, `finance_manager`). `requireAdmin` + `requirePermission()` guard every admin route; the UI check is cosmetic.
- **Validation:** every write endpoint validates with Zod and strips unknown fields.
- **Rate limits:** global, auth and enquiry-specific limiter.
- **Uploads:** MIME allow-list, 8 MB cap, and magic-byte verification before storage.
- **Audit:** sensitive admin actions (CRUD, status changes, refunds, settings) are written to `AuditLog` with redacted snapshots.
- **Secrets:** environment variables only; `.env*` is git-ignored; the settings API returns only boolean integration flags.

## 8. Extensibility for multiple Pandits / locations

Current models already separate `Customer`, `Puja`, `MuhuratDate`, `TimeSlot` and `Booking` by reference. Future multi-Pandit support would add a `Pandit` model and `pandit` references to `Puja`, `MuhuratDate` and `Booking`, plus tenant scoping middleware. Nothing in the API envelope or folder layout needs to change.

## 9. Key tradeoffs

| Decision | Reason |
| --- | --- |
| Atomic counters instead of transactions | Works on standalone MongoDB and Atlas; tested for races |
| Prices stored as INR integers | Avoids floating point errors; converted to paise at the gateway |
| Customer identity by phone | Devotees often book without accounts; phone is the practical identifier |
| Admin locale from a cookie | Keeps /admin URLs stable, shares NEXT_LOCALE with the public site and uses separate admin-*.json bundles |
| Client-side admin guard | Fast UX; real security is server-side RBAC |
| Static Hindi UI copy | Reviewed translations are preferable to runtime machine translation |
